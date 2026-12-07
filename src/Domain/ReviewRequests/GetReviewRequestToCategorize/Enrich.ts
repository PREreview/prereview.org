import { Effect, Match } from 'effect'
import { Preprints } from '../../Preprints/index.ts'
import type { ReviewRequestToCategorizeDetails } from './Query.ts'
import type { ReviewRequestToCategorize } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToCategorize.Enrich')(function* (
  details: ReviewRequestToCategorizeDetails,
) {
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToCategorize: details => preprints.getPreprintTitle(details.preprintId),
  })

  return { subject } satisfies ReviewRequestToCategorize
})
