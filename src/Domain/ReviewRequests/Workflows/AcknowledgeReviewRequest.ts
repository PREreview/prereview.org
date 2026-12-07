import { Effect } from 'effect'
import { Email } from '../../../ExternalInteractions/index.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import * as Queries from '../Queries/index.ts'

export const AcknowledgeReviewRequest = Effect.fn('ReviewRequests.acknowledgeReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* Queries.getReviewRequestToAcknowledge({ reviewRequestId })
    const preprint = yield* Preprints.getPreprintTitle(reviewRequest.preprintId)

    yield* Email.acknowledgeReviewRequest({ ...reviewRequest, subject: preprint })

    const sentAt = yield* Temporal.currentInstant

    yield* Commands.recordEmailSentToAcknowledgeReviewRequest({ sentAt, reviewRequestId })
  },
  Effect.catchTag(['ReviewRequestCannotBeAcknowledged', 'ReviewRequestWasAlreadyAcknowledged'], () => Effect.void),
  Effect.catch(error => new Errors.FailedToAcknowledgeReviewRequest({ cause: error })),
  Effect.scoped,
)
