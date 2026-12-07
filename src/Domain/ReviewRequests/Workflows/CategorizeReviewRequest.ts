import { Effect } from 'effect'
import { OpenAlexWorks } from '../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../types/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import { ReviewRequests } from '../ReviewRequests.ts'

export const CategorizeReviewRequest = Effect.fn('ReviewRequests.categorizeReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* ReviewRequests.getReviewRequestToCategorize(reviewRequestId)

    const categories = yield* OpenAlexWorks.getCategoriesForAReviewRequest(reviewRequest.preprint.id)

    yield* Commands.categorizeReviewRequest({
      language: reviewRequest.preprint.language,
      topics: categories.topics,
      reviewRequestId,
    })
  },
  Effect.catch(error => new Errors.FailedToCategorizeReviewRequest({ cause: error })),
)
