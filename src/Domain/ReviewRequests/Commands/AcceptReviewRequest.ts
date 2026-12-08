import type { Temporal } from '@js-temporal/polyfill'
import { Array, Data, Function, Match, Option, Result, type Types } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export interface Command {
  readonly acceptedAt: Temporal.Instant
  readonly reviewRequestId: Uuid.Uuid
}

export type Error =
  | Errors.ReviewRequestHasBeenRejected
  | Errors.UnknownReviewRequest
  | Errors.ReviewRequestHasBeenWithdrawn
  | Errors.ReviewRequestSubjectHasNotBeenRecognized

export type State =
  NotReceived | SubjectNotRecognized | NotAccepted | HasBeenAccepted | HasBeenRejected | HasBeenWithdrawn

export class NotReceived extends Data.TaggedClass('NotReceived') {}

export class SubjectNotRecognized extends Data.TaggedClass('SubjectNotRecognized') {}

export class NotAccepted extends Data.TaggedClass('NotAccepted') {}

export class HasBeenAccepted extends Data.TaggedClass('HasBeenAccepted') {}

export class HasBeenRejected extends Data.TaggedClass('HasBeenRejected') {}

export class HasBeenWithdrawn extends Data.TaggedClass('HasBeenWithdrawn') {}

export const createFilter = (reviewRequestId: Uuid.Uuid) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId },
  })

export const foldState = (events: ReadonlyArray<Events.ReviewRequestEvent>, reviewRequestId: Uuid.Uuid): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(reviewRequestId)))

  if (
    !Array.some(
      filteredEvents,
      hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestForADatasetWasReceived', 'ReviewRequestWasReceived'),
    )
  ) {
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

export const decide: {
  (state: State, command: Command): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error>
  (command: Command): (state: State) => Result.Result<Option.Option<Events.ReviewRequestEvent>, Error>
} = Function.dual(2, (state: State, command: Command): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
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
            acceptedAt: command.acceptedAt,
            reviewRequestId: command.reviewRequestId,
          }),
        ),
      ),
  }),
)

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
