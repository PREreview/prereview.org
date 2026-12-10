import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/RejectReviewRequest.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, Name, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const reviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const reviewRequestWasReceived = new Events.ReviewRequestWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: Doi.Doi('10.5281/zenodo.1234567'),
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasRejected = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
  reason: 'unsupported-work',
})
const otherReviewRequestWasRejected = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
  reason: 'unknown-work',
})
const reviewRequestWasWithdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
  reason: 'preprint-withdrawn-from-preprint-server',
})
const otherReviewRequestWasWithdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
  reason: 'mistakenly-requested',
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})

const input = {
  rejectedAt: Temporal.Now.instant(),
  reviewRequestId,
  reason: 'unsupported-work',
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  [
    'another review request',
    [
      otherReviewRequestForAPreprintWasReceived,
      otherReviewRequestForAPreprintWasAccepted,
      otherReviewRequestWasRejected,
      otherReviewRequestWasWithdrawn,
    ],
  ],
])('review request has not been received (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.RejectReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived]],
  ['received without a known subject', [reviewRequestWasReceived]],
  [
    'another review request was rejected',
    [reviewRequestForAPreprintWasReceived, otherReviewRequestForAPreprintWasReceived, otherReviewRequestWasRejected],
  ],
])('review request has not been rejected (%s)', (_case, events) => {
  it('rejects the review request', () => {
    const { foldState, decide } = _.RejectReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasRejected({
            rejectedAt: input.rejectedAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received', [reviewRequestForAPreprintWasReceived, reviewRequestWasWithdrawn]],
  ['accepted', [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted, reviewRequestWasWithdrawn]],
  ['rejected', [reviewRequestWasReceived, reviewRequestWasRejected, reviewRequestWasWithdrawn]],
])('review request has been withdrawn (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.RejectReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['accepted', [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted]],
  [
    'shared on the community Slack',
    [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted, reviewRequestWasSharedOnTheCommunitySlack],
  ],
])('review request has been accepted (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.RejectReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenAccepted({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived, reviewRequestWasRejected]],
  ['received without a known subject', [reviewRequestWasReceived, reviewRequestWasRejected]],
])('review request has already been rejected (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.RejectReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})
