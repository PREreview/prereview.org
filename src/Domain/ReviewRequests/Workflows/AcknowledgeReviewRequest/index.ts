import { Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { AcknowledgeReviewRequest as executeAcknowledgeReviewRequest } from './AcknowledgeReviewRequest.ts'

export const AcknowledgeReviewRequest = Workflow.make('AcknowledgeReviewRequest', {
  error: Errors.FailedToAcknowledgeReviewRequest,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const layer = AcknowledgeReviewRequest.toLayer(({ reviewRequestId }) =>
  Activity.make({
    name: AcknowledgeReviewRequest._tag,
    error: AcknowledgeReviewRequest.errorSchema,
    execute: executeAcknowledgeReviewRequest(reviewRequestId),
  }),
)
