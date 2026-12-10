import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/RecordReviewRequestSharedOnTheCommunitySlack.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const reviewRequestWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})
const otherReviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC442'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000059'),
  reviewRequestId: otherReviewRequestId,
})

const input = {
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
} satisfies _.Input

test.each<[string, ReadonlyArray<Events.Event>, _.Input, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  [
    'not shared (no events)',
    [],
    input,
    Result.succeed(Option.some(new Events.ReviewRequestWasSharedOnTheCommunitySlack(input))),
  ],
  [
    'not shared (other events)',
    [reviewRequestWasAccepted],
    input,
    Result.succeed(Option.some(new Events.ReviewRequestWasSharedOnTheCommunitySlack(input))),
  ],
  [
    'not shared (another review request was)',
    [otherReviewRequestWasSharedOnTheCommunitySlack],
    input,
    Result.succeed(Option.some(new Events.ReviewRequestWasSharedOnTheCommunitySlack(input))),
  ],
  ['shared with the same message', [reviewRequestWasSharedOnTheCommunitySlack], input, Result.succeed(Option.none())],
  [
    'shared with the same message (other events)',
    [
      reviewRequestWasAccepted,
      reviewRequestWasSharedOnTheCommunitySlack,
      otherReviewRequestWasSharedOnTheCommunitySlack,
    ],
    input,
    Result.succeed(Option.none()),
  ],
  [
    'shared in a different channel',
    [reviewRequestWasSharedOnTheCommunitySlack],
    { ...input, channelId: Slack.ChannelId.make('C123ABC442') },
    Result.fail(new ReviewRequests.ReviewRequestWasAlreadySharedOnTheCommunitySlack()),
  ],
  [
    'shared with a different message',
    [reviewRequestWasSharedOnTheCommunitySlack],
    { ...input, messageTimestamp: Slack.Timestamp.make('1401383885.000059') },
    Result.fail(new ReviewRequests.ReviewRequestWasAlreadySharedOnTheCommunitySlack()),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.RecordReviewRequestSharedOnTheCommunitySlack

  const actual = decide(foldState(events, input), input)

  expect(actual).toStrictEqual(expected)
})
