import { Array, Data, Match, type Option, Result } from 'effect'
import type { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid.Uuid
  readonly requestedAt: Temporal.Instant
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewIsBeingPublished extends Data.TaggedError('PreprintReviewIsBeingPublished') {}

export class PreprintReviewHasBeenPublished extends Data.TaggedError('PreprintReviewHasBeenPublished') {}

export type Error = PreprintReviewHasNotBeenImported | PreprintReviewIsBeingPublished | PreprintReviewHasBeenPublished

type State = NotImported | IsReady | IsBeingPublished | HasBeenPublished

class NotImported extends Data.TaggedClass('NotImported') {}

class IsReady extends Data.TaggedClass('IsReady') {}

class IsBeingPublished extends Data.TaggedClass('IsBeingPublished') {}

class HasBeenPublished extends Data.TaggedClass('HasBeenPublished') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'PublicationOfPreprintReviewWasRequested',
      'PreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId: input.preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const tags = Array.map(Array.filter(events, Events.matches(createFilter(input))), event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (Array.contains(tags, 'PreprintReviewWasPublished')) {
    return new HasBeenPublished()
  }

  if (Array.contains(tags, 'PublicationOfPreprintReviewWasRequested')) {
    return new IsBeingPublished()
  }

  return new IsReady()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    IsBeingPublished: () => Result.fail(new PreprintReviewIsBeingPublished()),
    HasBeenPublished: () => Result.fail(new PreprintReviewHasBeenPublished()),
    IsReady: () =>
      Result.succeedSome(
        new Events.PublicationOfPreprintReviewWasRequested({
          preprintReviewId: input.preprintReviewId,
          requestedAt: input.requestedAt,
        }),
      ),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.requestPublicationOfPreprintReview',
  createFilter,
  foldState,
  decide,
})
