import { Effect, Match } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints, requirePreprintTitle } from '../../Preprints/index.ts'
import type { ReviewRequestToCategorizeDetails } from './Query.ts'
import type { ReviewRequestToCategorize } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToCategorize.Enrich')(function* (
  details: ReviewRequestToCategorizeDetails,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToCategorize: details =>
      Effect.flatMap(preprints.getPreprintTitle(details.preprintId), requirePreprintTitle),
    ReviewRequestForADatasetToCategorize: details => datasets.getDatasetTitle(details.datasetId),
  })

  return { subject } satisfies ReviewRequestToCategorize
})
