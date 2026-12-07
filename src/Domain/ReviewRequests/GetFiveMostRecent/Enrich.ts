import { Array, Effect } from 'effect'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { Preprints } from '../../Preprints/index.ts'
import type { ListedReviewRequest } from './ListRecentReviewRequests.ts'
import { RecentPreprintReviewRequest } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getFiveMostRecent.Enrich')(function* (
  reviewRequest: ListedReviewRequest,
) {
  const preprints = yield* Preprints

  return new RecentPreprintReviewRequest({
    published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
    preprint: yield* preprints.getPreprintTitle(reviewRequest.preprintId),
    fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
    subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
  })
})
