import { Effect, pipe } from 'effect'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Query, type Result } from './Query.ts'

export type ListAllPublishedReviewRequestsForStats = Effect.Effect<Result, ReviewRequestsAreUnavailable>

export const ListAllPublishedReviewRequestsForStats: Effect.Effect<
  ListAllPublishedReviewRequestsForStats,
  never,
  StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const query = yield* Queries.makeStatefulQuery(Query)

  return pipe(
    query(),
    Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
    Effect.withSpan('ReviewRequests.listAllPublishedReviewRequestsForStats'),
  )
})
