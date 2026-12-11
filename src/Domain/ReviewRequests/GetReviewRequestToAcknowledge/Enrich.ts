import { Effect, Match } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints, requirePreprintTitle } from '../../Preprints/index.ts'
import type { ReviewRequestToAcknowledgeDetails } from './Query.ts'
import type { ReviewRequestToAcknowledge } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToAcknowledge.Enrich')(function* (
  details: ReviewRequestToAcknowledgeDetails,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToAcknowledge: details =>
      Effect.flatMap(preprints.getPreprintTitle(details.preprintId), requirePreprintTitle),
    ReviewRequestForADatasetToAcknowledge: details => datasets.getDatasetTitle(details.datasetId),
  })

  return { requester: details.requester, subject } satisfies ReviewRequestToAcknowledge
})
