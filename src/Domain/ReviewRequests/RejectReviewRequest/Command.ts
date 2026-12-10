import { Array, Data, Match, Option, Result, Schema, type Types } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  rejectedAt: Temporal.InstantSchema,
  reviewRequestId: Uuid.UuidSchema,
  reason: Schema.Literals(['unknown-work', 'unsupported-work']),
})

export type Error =
  Errors.ReviewRequestHasBeenAccepted | Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenWithdrawn

type State = NotReceived | NotRejected | HasBeenRejected | HasBeenAccepted | HasBeenWithdrawn

class NotReceived extends Data.TaggedClass('NotReceived') {}

class NotRejected extends Data.TaggedClass('NotRejected') {}

class HasBeenRejected extends Data.TaggedClass('HasBeenRejected') {}

class HasBeenAccepted extends Data.TaggedClass('HasBeenAccepted') {}

class HasBeenWithdrawn extends Data.TaggedClass('HasBeenWithdrawn') {}

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestWasRejected',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (!Array.some(filteredEvents, hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestWasReceived'))) {
    return new NotReceived()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasWithdrawn'))) {
    return new HasBeenWithdrawn()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
    return new HasBeenRejected()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))) {
    return new HasBeenAccepted()
  }

  return new NotRejected()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    NotReceived: () => Result.fail(new Errors.UnknownReviewRequest({})),
    HasBeenAccepted: () => Result.fail(new Errors.ReviewRequestHasBeenAccepted({})),
    HasBeenWithdrawn: () => Result.fail(new Errors.ReviewRequestHasBeenWithdrawn({})),
    HasBeenRejected: () => Result.succeed(Option.none()),
    NotRejected: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasRejected({
            rejectedAt: input.rejectedAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.rejectReviewRequest',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
