import { Effect } from 'effect'
import { Email } from '../../../ExternalInteractions/index.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import { ReviewRequests } from '../ReviewRequests.ts'

export const AcknowledgeReviewRequest = Effect.fn('ReviewRequests.acknowledgeReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* ReviewRequests.getReviewRequestToAcknowledge(reviewRequestId)

    yield* Email.acknowledgeReviewRequest({ requester: reviewRequest.requester, subject: reviewRequest.preprint })

    const sentAt = yield* Temporal.currentInstant

    yield* Commands.recordEmailSentToAcknowledgeReviewRequest({ sentAt, reviewRequestId })
  },
  Effect.catchTag(['ReviewRequestCannotBeAcknowledged', 'ReviewRequestWasAlreadyAcknowledged'], () => Effect.void),
  Effect.catch(error => new Errors.FailedToAcknowledgeReviewRequest({ cause: error })),
  Effect.scoped,
)
