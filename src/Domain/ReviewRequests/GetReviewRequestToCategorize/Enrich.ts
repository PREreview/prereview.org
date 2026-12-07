import { Effect } from 'effect'
import { Preprints } from '../../Preprints/index.ts'
import type { ReviewRequestToCategorizeDetails } from './Query.ts'
import type { ReviewRequestToCategorize } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToCategorize.Enrich')(function* (
  details: ReviewRequestToCategorizeDetails,
) {
  const preprints = yield* Preprints

  const preprint = yield* preprints.getPreprintTitle(details.preprintId)

  return { preprint } satisfies ReviewRequestToCategorize
})
