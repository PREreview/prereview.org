import { Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { NotifyCommunitySlack as executeNotifyCommunitySlackOfReviewRequest } from './NotifyCommunitySlack.ts'

export const NotifyCommunitySlackOfReviewRequest = Workflow.make('NotifyCommunitySlackOfReviewRequest', {
  error: Errors.FailedToNotifyCommunitySlack,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const layer = NotifyCommunitySlackOfReviewRequest.toLayer(({ reviewRequestId }) =>
  Activity.make({
    name: NotifyCommunitySlackOfReviewRequest._tag,
    error: NotifyCommunitySlackOfReviewRequest.errorSchema,
    execute: executeNotifyCommunitySlackOfReviewRequest(reviewRequestId),
  }),
)
