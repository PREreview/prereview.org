import { Array, Effect, Match, Option } from 'effect'
import { getTopicSubfield } from '../../../types/Topic.ts'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints } from '../../Preprints/index.ts'
import type { ListedReviewRequest } from './ListPublishedReviewRequests.ts'
import { DatasetReviewRequestForPrereviewer, PreprintReviewRequestForPrereviewer } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.listForPrereviewer.Enrich')(function* (
  reviewRequest: ListedReviewRequest,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const published = reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate()
  const subfields = Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield))

  return yield* Match.valueTags(reviewRequest, {
    PreprintReviewRequest: reviewRequest =>
      Effect.map(
        preprints.getPreprintTitle(reviewRequest.preprintId),
        Match.valueTags({
          PreprintTitle: preprint =>
            Option.some(new PreprintReviewRequestForPrereviewer({ published, subfields, preprint })),
          WithdrawnPreprintTitle: () => Option.none(),
        }),
      ),
    DatasetReviewRequest: reviewRequest =>
      Effect.map(datasets.getDatasetTitle(reviewRequest.datasetId), dataset =>
        Option.some(new DatasetReviewRequestForPrereviewer({ published, subfields, dataset })),
      ),
  })
})
