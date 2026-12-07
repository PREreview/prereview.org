import { Effect, pipe } from 'effect'
import type * as Datasets from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Query } from './Query.ts'

export type DoesADatasetHaveAReviewRequest = (
  datasetId: Datasets.DatasetId,
) => Effect.Effect<boolean, ReviewRequestsAreUnavailable>

export const DoesADatasetHaveAReviewRequest: Effect.Effect<
  DoesADatasetHaveAReviewRequest,
  never,
  StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const query = yield* Queries.makeStatefulQuery(Query)

  return (datasetId: Datasets.DatasetId) =>
    pipe(
      query({ datasetId }),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.doesADatasetHaveAReviewRequest'),
    )
})
