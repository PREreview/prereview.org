import { Array, Data, flow, Match, Option, Result, Schema, type Types } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  publishedAt: Temporal.InstantSchema,
  reviewRequestId: Uuid.UuidSchema,
})

export type Error =
  Errors.UnknownReviewRequest | Errors.ReviewRequestNotReadyToBePublished | Errors.ReviewRequestHasBeenPublished

type State = NotStarted | NotReady | IsReady | HasBeenPublished

class NotStarted extends Data.TaggedClass('NotStarted') {}

class NotReady extends Data.TaggedClass('NotReady')<{
  missing: ['PersonaForAReviewRequestWasChosen']
}> {}

class IsReady extends Data.TaggedClass('IsReady') {}

class HasBeenPublished extends Data.TaggedClass('HasBeenPublished') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (
    !Array.some(filteredEvents, hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'))
  ) {
    return new NotStarted()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasPublished'))) {
    return new HasBeenPublished()
  }

  if (!Array.some(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen'))) {
    return new NotReady({ missing: ['PersonaForAReviewRequestWasChosen'] })
  }

  return new IsReady()
}

const decide = (state: State, input: Input): Result.Result<Events.ReviewRequestEvent, Error> =>
  Match.valueTags(state, {
    NotStarted: () => Result.fail(new Errors.UnknownReviewRequest({})),
    NotReady: ({ missing }) => Result.fail(new Errors.ReviewRequestNotReadyToBePublished({ missing })),
    IsReady: () =>
      Result.succeed(
        new Events.ReviewRequestWasPublished({
          publishedAt: input.publishedAt,
          reviewRequestId: input.reviewRequestId,
        }),
      ),
    HasBeenPublished: () => Result.fail(new Errors.ReviewRequestHasBeenPublished({})),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.publishReviewRequest',
  inputSchema: Input,
  createFilter,
  foldState,
  decide: flow(decide, Result.map(Option.some)),
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
