import { Effect, pipe } from 'effect'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Query } from './Query.ts'

export type DoesAPreprintHaveAReviewRequest = (
  preprintId: Preprints.IndeterminatePreprintId,
) => Effect.Effect<boolean, ReviewRequestsAreUnavailable>

export const DoesAPreprintHaveAReviewRequest: Effect.Effect<
  DoesAPreprintHaveAReviewRequest,
  never,
  StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const query = yield* Queries.makeStatefulQuery(Query)

  return (preprintId: Preprints.IndeterminatePreprintId) =>
    pipe(
      query({ preprintId }),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.doesAPreprintHaveAReviewRequest'),
    )
})
