import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenPublished,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type Input, type NextExpectedCommand, Query } from './Query.ts'

export type GetNextExpectedCommandForAUserOnAReviewRequest = (
  input: Input,
) => Effect.Effect<
  NextExpectedCommand,
  UnknownReviewRequest | ReviewRequestHasBeenPublished | ReviewRequestsAreUnavailable
>

export const GetNextExpectedCommandForAUserOnAReviewRequest: Effect.Effect<
  GetNextExpectedCommandForAUserOnAReviewRequest,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest', { attributes: input }),
    )
})
