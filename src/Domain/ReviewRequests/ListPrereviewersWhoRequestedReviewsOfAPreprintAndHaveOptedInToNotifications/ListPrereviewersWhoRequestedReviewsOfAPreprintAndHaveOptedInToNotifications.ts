import { Effect, pipe } from 'effect'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { type Input, Query, type Result } from './Query.ts'

export type ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications = (
  preprintId: Input,
) => Effect.Effect<Result, ReviewRequestsAreUnavailable>

export const ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: Effect.Effect<
  ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
  never,
  StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const query = yield* Queries.makeStatefulQuery(Query)

  return (preprintId: Input) =>
    pipe(
      query(preprintId),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications'),
    )
})
