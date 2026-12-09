import { Effect, Match } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints } from '../../Preprints/index.ts'
import type { ReviewRequest } from './Query.ts'
import { DatasetReviewRequestForAPrereviewer, PreprintReviewRequestForAPrereviewer } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestForAPrereviewer.Enrich')(function* (
  reviewRequest: ReviewRequest,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  return yield* Match.valueTags(reviewRequest, {
    PreprintReviewRequest: ({ preprintId, persona, published }) =>
      Effect.map(
        preprints.getPreprintTitle(preprintId),
        preprint => new PreprintReviewRequestForAPrereviewer({ preprint, persona, published }),
      ),
    DatasetReviewRequest: ({ datasetId, persona, published }) =>
      Effect.map(
        datasets.getDatasetTitle(datasetId),
        dataset => new DatasetReviewRequestForAPrereviewer({ dataset, persona, published }),
      ),
  })
})
