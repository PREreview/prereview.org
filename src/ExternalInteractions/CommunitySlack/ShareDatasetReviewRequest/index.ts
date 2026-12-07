import { Data, Effect, pipe } from 'effect'
import { Slack } from '../../../ExternalApis/index.ts'
import { requestAReviewChannelId } from '../ChannelIds.ts'
import { DatasetReviewRequestToChatPostMessageInputs } from './DatasetReviewRequestToChatPostMessageInputs.ts'
import { type DatasetReviewRequest, GenerateThread } from './GenerateThread.ts'

export type { DatasetReviewRequest } from './GenerateThread.ts'

export class FailedToShareDatasetReviewRequest extends Data.TaggedError('FailedToShareDatasetReviewRequest')<{
  cause?: unknown
}> {}

export const ShareDatasetReviewRequest = Effect.fn('CommunitySlack.shareDatasetReviewRequest')(
  function* (reviewRequest: DatasetReviewRequest) {
    const [post, ...replies] = yield* pipe(
      Effect.succeed(reviewRequest),
      Effect.bind('thread', GenerateThread),
      Effect.andThen(DatasetReviewRequestToChatPostMessageInputs),
    )

    const message = yield* postMessageOnSlack({ ...post, channel: yield* requestAReviewChannelId })

    yield* Effect.forEach(replies, post =>
      Effect.delay(postMessageOnSlack({ ...post, channel: message.channel, threadTs: message.ts }), '100 millis'),
    )

    return message
  },
  Effect.catch(error => new FailedToShareDatasetReviewRequest({ cause: error })),
  Effect.map(message => ({ channelId: message.channel, messageTimestamp: message.ts })),
)

function postMessageOnSlack(message: Slack.ChatPostMessageInput) {
  return Effect.acquireRelease(Slack.chatPostMessage(message), (id, exit) =>
    Effect.matchCauseEffectEager(exit, {
      onFailure: () =>
        Effect.catch(Slack.chatDelete(id), error =>
          Effect.logError('Unable to delete Slack message').pipe(Effect.annotateLogs({ id, error })),
        ),
      onSuccess: () => Effect.void,
    }),
  )
}
