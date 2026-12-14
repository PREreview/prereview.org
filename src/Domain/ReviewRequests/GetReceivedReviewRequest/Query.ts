import { Array, Match, Result, Schema, type Types } from 'effect'
import { type Doi, type Handle, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export interface ReceivedReviewRequest {
  readonly id: Uuid.Uuid
  readonly subject: Doi.Doi | Handle.Handle
}

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema })

export type Result = Result.Result<
  ReceivedReviewRequest,
  Errors.ReviewRequestHasBeenAccepted | Errors.ReviewRequestHasBeenRejected | Errors.UnknownReviewRequest
>

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
    ],
    predicates: { reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(input)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    const received = yield* Result.fromOption(
      Array.findLast(filteredEvents, hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestWasReceived')),
      () => new Errors.UnknownReviewRequest({}),
    )

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenAccepted({}))
    }

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenRejected({}))
    }

    return Match.valueTags(received, {
      ReviewRequestForAPreprintWasReceived: (received): ReceivedReviewRequest => ({
        id: received.reviewRequestId,
        subject: received.preprintId.value,
      }),
      ReviewRequestWasReceived: (received): ReceivedReviewRequest => ({
        id: received.reviewRequestId,
        subject: received.subject,
      }),
    })
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReceivedReviewRequest.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
