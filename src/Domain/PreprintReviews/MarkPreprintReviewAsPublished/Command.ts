import { Array, Data, Match, type Option, Result } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
  readonly publicationDate: Temporal.Instant
}

type Requirement = 'PreprintReviewWasCategorized' | 'PreprintReviewWasAssignedADoi'

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PublicationOfPreprintReviewWasNotRequested extends Data.TaggedError(
  'PublicationOfPreprintReviewWasNotRequested',
) {}

export class PreprintReviewNotReadyToBeMarkedAsPublished extends Data.TaggedError(
  'PreprintReviewNotReadyToBeMarkedAsPublished',
)<{ missing: Array.NonEmptyReadonlyArray<Requirement> }> {}

export type Error =
  | PreprintReviewHasNotBeenImported
  | PublicationOfPreprintReviewWasNotRequested
  | PreprintReviewNotReadyToBeMarkedAsPublished

type State = NotImported | NotRequested | NotReady | IsReady | AlreadyMarkedAsPublished

class NotImported extends Data.TaggedClass('NotImported') {}

class NotRequested extends Data.TaggedClass('NotRequested') {}

class NotReady extends Data.TaggedClass('NotReady')<{ missing: Array.NonEmptyReadonlyArray<Requirement> }> {}

class IsReady extends Data.TaggedClass('IsReady') {}

class AlreadyMarkedAsPublished extends Data.TaggedClass('AlreadyMarkedAsPublished') {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'PreprintReviewWasCategorized',
      'PublicationOfPreprintReviewWasRequested',
      'PreprintReviewWasAssignedADoi',
      'PreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const tags = Array.map(Array.filter(events, Events.matches(createFilter(input))), event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (Array.contains(tags, 'PreprintReviewWasPublished')) {
    return new AlreadyMarkedAsPublished()
  }

  if (!Array.contains(tags, 'PublicationOfPreprintReviewWasRequested')) {
    return new NotRequested()
  }

  const missing = Array.filter(
    ['PreprintReviewWasCategorized', 'PreprintReviewWasAssignedADoi'] as const,
    requirement => !Array.contains(tags, requirement),
  )

  return Array.match(missing, {
    onEmpty: () => new IsReady(),
    onNonEmpty: missing => new NotReady({ missing }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    NotRequested: () => Result.fail(new PublicationOfPreprintReviewWasNotRequested()),
    NotReady: ({ missing }) => Result.fail(new PreprintReviewNotReadyToBeMarkedAsPublished({ missing })),
    IsReady: () =>
      Result.succeedSome(
        new Events.PreprintReviewWasPublished({
          preprintReviewId: input.preprintReviewId,
          publicationDate: input.publicationDate,
        }),
      ),
    AlreadyMarkedAsPublished: () => Result.succeedNone,
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.markPreprintReviewAsPublished',
  createFilter,
  foldState,
  decide,
})
