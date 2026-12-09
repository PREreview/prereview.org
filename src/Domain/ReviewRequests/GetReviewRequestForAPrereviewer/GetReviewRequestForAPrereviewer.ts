import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable, type UnknownReviewRequest } from '../Errors.ts'
import { type Input, Query, type ReviewRequestForAPrereviewer } from './Query.ts'

export type GetReviewRequestForAPrereviewer = (
  input: Input,
) => Effect.Effect<ReviewRequestForAPrereviewer, UnknownReviewRequest | ReviewRequestsAreUnavailable>

export const GetReviewRequestForAPrereviewer: Effect.Effect<
  GetReviewRequestForAPrereviewer,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.getReviewRequestForAPrereviewer', { attributes: input }),
    )
})
