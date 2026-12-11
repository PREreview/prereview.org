import { Effect } from 'effect'
import { OpenAlexWorks } from '../../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { ReviewRequests } from '../../ReviewRequests.ts'

export const CategorizeReviewRequest = Effect.fn('Workflows.CategorizeReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* ReviewRequests.getReviewRequestToCategorize(reviewRequestId)

    const categories = yield* OpenAlexWorks.getCategoriesForAReviewRequest(reviewRequest.subject.id)

    yield* ReviewRequests.categorizeReviewRequest({
      language: reviewRequest.subject.language,
      topics: categories.topics,
      reviewRequestId,
    })
  },
  Effect.catchTag('ReviewRequestCannotBeCategorized', () => Effect.void),
  Effect.catch(error => new Errors.FailedToCategorizeReviewRequest({ cause: error })),
)
