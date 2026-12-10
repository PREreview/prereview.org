import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenAccepted,
  type ReviewRequestHasBeenRejected,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type Input, Query, type ReceivedReviewRequest } from './Query.ts'

export type GetReceivedReviewRequest = (
  input: Input,
) => Effect.Effect<
  ReceivedReviewRequest,
  ReviewRequestHasBeenAccepted | ReviewRequestHasBeenRejected | UnknownReviewRequest | ReviewRequestsAreUnavailable
>

export const GetReceivedReviewRequest: Effect.Effect<GetReceivedReviewRequest, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (input: Input) =>
      pipe(
        query(input),
        Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
        Effect.withSpan('ReviewRequests.getReceivedReviewRequest', { attributes: input }),
      )
  })
