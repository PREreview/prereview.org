import { Effect, Match } from 'effect'
import { CommunitySlack } from '../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../types/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import { ReviewRequests } from '../ReviewRequests.ts'

export const NotifyCommunitySlack = Effect.fn('ReviewRequests.notifyCommunitySlack')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* ReviewRequests.getReviewRequestToShareOnTheCommunitySlack(reviewRequestId)

    const message = yield* Match.valueTags(reviewRequest, {
      ReviewRequestForAPreprintToShare: CommunitySlack.sharePreprintReviewRequest,
      ReviewRequestForADatasetToShare: CommunitySlack.shareDatasetReviewRequest,
    })

    yield* Commands.recordReviewRequestSharedOnTheCommunitySlack({
      channelId: message.channelId,
      messageTimestamp: message.messageTimestamp,
      reviewRequestId,
    })
  },
  Effect.catch(error => new Errors.FailedToNotifyCommunitySlack({ cause: error })),
  Effect.scoped,
)
