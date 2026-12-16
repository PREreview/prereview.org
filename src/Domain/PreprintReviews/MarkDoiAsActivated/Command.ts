import { Array, Data, Match, type Option, Result } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewHasNotBeenPublished extends Data.TaggedError('PreprintReviewHasNotBeenPublished') {}

export class PreprintReviewHasNotBeenAssignedADoi extends Data.TaggedError('PreprintReviewHasNotBeenAssignedADoi') {}

export type Error =
  PreprintReviewHasNotBeenImported | PreprintReviewHasNotBeenPublished | PreprintReviewHasNotBeenAssignedADoi

type State = NotImported | NotPublished | HasNotBeenAssignedADoi | HasAnInactiveDoi | HasAnActiveDoi

class NotImported extends Data.TaggedClass('NotImported') {}

class NotPublished extends Data.TaggedClass('NotPublished') {}

class HasNotBeenAssignedADoi extends Data.TaggedClass('HasNotBeenAssignedADoi') {}

class HasAnInactiveDoi extends Data.TaggedClass('HasAnInactiveDoi') {}

class HasAnActiveDoi extends Data.TaggedClass('HasAnActiveDoi') {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'PreprintReviewWasPublished',
      'PreprintReviewWasAssignedADoi',
      'PreprintReviewDoiWasActivated',
    ],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const tags = Array.map(Array.filter(events, Events.matches(createFilter(input))), event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (!Array.contains(tags, 'PreprintReviewWasPublished')) {
    return new NotPublished()
  }

  if (!Array.contains(tags, 'PreprintReviewWasAssignedADoi')) {
    return new HasNotBeenAssignedADoi()
  }

  if (Array.contains(tags, 'PreprintReviewDoiWasActivated')) {
    return new HasAnActiveDoi()
  }

  return new HasAnInactiveDoi()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    NotPublished: () => Result.fail(new PreprintReviewHasNotBeenPublished()),
    HasNotBeenAssignedADoi: () => Result.fail(new PreprintReviewHasNotBeenAssignedADoi()),
    HasAnInactiveDoi: () =>
      Result.succeedSome(new Events.PreprintReviewDoiWasActivated({ preprintReviewId: input.preprintReviewId })),
    HasAnActiveDoi: () => Result.succeedNone,
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.markDoiAsActivated',
  createFilter,
  foldState,
  decide,
})
