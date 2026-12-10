import { Layer } from 'effect'
import { AcknowledgeReviewRequest, layer as acknowledgeReviewRequestLayer } from './AcknowledgeReviewRequest/index.ts'
import { CategorizeReviewRequest, layer as categorizeReviewRequestLayer } from './CategorizeReviewRequest/index.ts'
import {
  NotifyCommunitySlackOfReviewRequest,
  layer as notifyCommunitySlackOfReviewRequestLayer,
} from './NotifyCommunitySlackOfReviewRequest/index.ts'
import {
  ProcessReceivedReviewRequest,
  layer as processReceivedReviewRequestLayer,
} from './ProcessReceivedReviewRequest/index.ts'

export {
  AcknowledgeReviewRequest,
  CategorizeReviewRequest,
  NotifyCommunitySlackOfReviewRequest,
  ProcessReceivedReviewRequest,
}

export const workflowsLayer = Layer.mergeAll(
  acknowledgeReviewRequestLayer,
  categorizeReviewRequestLayer,
  notifyCommunitySlackOfReviewRequestLayer,
  processReceivedReviewRequestLayer,
)
