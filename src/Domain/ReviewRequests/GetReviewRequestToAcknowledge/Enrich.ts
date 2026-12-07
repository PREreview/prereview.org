import { Effect, Match } from 'effect'
import { Preprints } from '../../Preprints/index.ts'
import type { ReviewRequestToAcknowledgeDetails } from './Query.ts'
import type { ReviewRequestToAcknowledge } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToAcknowledge.Enrich')(function* (
  details: ReviewRequestToAcknowledgeDetails,
) {
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToAcknowledge: details => preprints.getPreprintTitle(details.preprintId),
  })

  return { requester: details.requester, subject } satisfies ReviewRequestToAcknowledge
})
