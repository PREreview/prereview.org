import { Array, Data, Match, Option, Result, Schema, type Types } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  withdrawnAt: Temporal.InstantSchema,
  reviewRequestId: Uuid.UuidSchema,
  reason: Schema.Literals([
    'preprint-withdrawn-from-preprint-server',
    'mistakenly-requested',
    'requester-changed-their-mind',
  ]),
})

export type Error = Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenRejected

type State =
  | UnknownReviewRequest
  | HasNotBeenAccepted
  | HasBeenRejected
  | HasNotBeenPublished
  | HasBeenPublished
  | HasBeenWithdrawn

class UnknownReviewRequest extends Data.TaggedClass('UnknownReviewRequest') {}

class HasNotBeenAccepted extends Data.TaggedClass('HasNotBeenAccepted') {}

class HasBeenRejected extends Data.TaggedClass('HasBeenRejected') {}

class HasNotBeenPublished extends Data.TaggedClass('HasNotBeenPublished') {}

class HasBeenPublished extends Data.TaggedClass('HasBeenPublished') {}

class HasBeenWithdrawn extends Data.TaggedClass('HasBeenWithdrawn') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestWasPublished',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
      'ReviewRequestByAPrereviewerWasImported',
      'ReviewRequestFromAPreprintServerWasImported',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (
    !Array.some(
      filteredEvents,
      hasTag(
        'ReviewRequestWasPublished',
        'ReviewRequestForAPreprintWasReceived',
        'ReviewRequestWasReceived',
        'ReviewRequestByAPrereviewerWasImported',
        'ReviewRequestFromAPreprintServerWasImported',
      ),
    )
  ) {
    return new UnknownReviewRequest()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasWithdrawn'))) {
    return new HasBeenWithdrawn()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
    return new HasBeenRejected()
  }

  if (
    Array.some(filteredEvents, hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestWasReceived')) &&
    !Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))
  ) {
    return new HasNotBeenAccepted()
  }

  if (
    !Array.some(
      filteredEvents,
      hasTag(
        'ReviewRequestWasPublished',
        'ReviewRequestWasAccepted',
        'ReviewRequestByAPrereviewerWasImported',
        'ReviewRequestFromAPreprintServerWasImported',
      ),
    )
  ) {
    return new HasNotBeenPublished()
  }

  return new HasBeenPublished()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    UnknownReviewRequest: () => Result.fail(new Errors.UnknownReviewRequest({})),
    HasNotBeenPublished: () => Result.fail(new Errors.UnknownReviewRequest({})),
    HasNotBeenAccepted: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasWithdrawn({
            withdrawnAt: input.withdrawnAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
    HasBeenRejected: () => Result.fail(new Errors.ReviewRequestHasBeenRejected({})),
    HasBeenPublished: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasWithdrawn({
            withdrawnAt: input.withdrawnAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
    HasBeenWithdrawn: () => Result.succeed(Option.none()),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.withdrawReviewRequest',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
