import { Array, Data, Match, Option, Result, Schema, type Types } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ acceptedAt: Temporal.InstantSchema, reviewRequestId: Uuid.UuidSchema })

export type Error =
  | Errors.ReviewRequestHasBeenRejected
  | Errors.UnknownReviewRequest
  | Errors.ReviewRequestHasBeenWithdrawn
  | Errors.ReviewRequestSubjectHasNotBeenRecognized

type State = NotReceived | SubjectNotRecognized | NotAccepted | HasBeenAccepted | HasBeenRejected | HasBeenWithdrawn

class NotReceived extends Data.TaggedClass('NotReceived') {}

class SubjectNotRecognized extends Data.TaggedClass('SubjectNotRecognized') {}

class NotAccepted extends Data.TaggedClass('NotAccepted') {}

class HasBeenAccepted extends Data.TaggedClass('HasBeenAccepted') {}

class HasBeenRejected extends Data.TaggedClass('HasBeenRejected') {}

class HasBeenWithdrawn extends Data.TaggedClass('HasBeenWithdrawn') {}

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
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

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))) {
    return new HasBeenAccepted()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
    return new HasBeenRejected()
  }

  if (
    Array.some(filteredEvents, hasTag('ReviewRequestWasReceived')) &&
    !Array.some(filteredEvents, hasTag('ReviewRequestSubjectWasRecognized'))
  ) {
    return new SubjectNotRecognized()
  }

  return new NotAccepted()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    NotReceived: () => Result.fail(new Errors.UnknownReviewRequest({})),
    HasBeenRejected: () => Result.fail(new Errors.ReviewRequestHasBeenRejected({})),
    HasBeenWithdrawn: () => Result.fail(new Errors.ReviewRequestHasBeenWithdrawn({})),
    SubjectNotRecognized: () => Result.fail(new Errors.ReviewRequestSubjectHasNotBeenRecognized({})),
    HasBeenAccepted: () => Result.succeed(Option.none()),
    NotAccepted: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasAccepted({
            acceptedAt: input.acceptedAt,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.acceptReviewRequest',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
