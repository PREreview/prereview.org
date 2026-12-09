import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenPublished,
  type ReviewRequestNotReadyToBePublished,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type Input, Query, type ReviewRequestReadyToBePublished } from './Query.ts'

export type GetReviewRequestReadyToBePublished = (
  input: Input,
) => Effect.Effect<
  ReviewRequestReadyToBePublished,
  | UnknownReviewRequest
  | ReviewRequestHasBeenPublished
  | ReviewRequestNotReadyToBePublished
  | ReviewRequestsAreUnavailable
>

export const GetReviewRequestReadyToBePublished: Effect.Effect<
  GetReviewRequestReadyToBePublished,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.getReviewRequestReadyToBePublished', { attributes: input }),
    )
})
