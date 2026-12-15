import { Effect, Match } from 'effect'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { PreprintReviews } from '../../PreprintReviews/index.ts'
import type { ReviewIdForInvitation } from './Query.ts'

export const Enrich = Effect.fn('AuthorInvites.getReviewForInvitation.Enrich')(function* (
  review: ReviewIdForInvitation,
) {
  const datasetReviewQueries = yield* DatasetReviewQueries
  const preprintReviews = yield* PreprintReviews

  return yield* Match.value(review).pipe(
    Match.discriminatorsExhaustive('type')({
      dataset: ({ id }) => datasetReviewQueries.getPublishedDatasetReview(id),
      preprint: ({ id }) => preprintReviews.getPublishedPreprintReview(id),
    }),
  )
})
