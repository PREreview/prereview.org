import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/AcceptReviewRequest.ts'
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
const reviewRequestSubjectWasRecognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId,
  subject: {
    type: 'dataset',
    id: new Datasets.ZenodoDatasetId({ value: Doi.Doi('10.5281/zenodo.1234567') }),
  },
})
const otherReviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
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
  reviewRequestId,
  reason: 'mistakenly-requested',
})
const reviewRequestWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})

const input = {
  acceptedAt: Temporal.Now.instant(),
  reviewRequestId,
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['another review request', [otherReviewRequestForAPreprintWasReceived, otherReviewRequestForAPreprintWasAccepted]],
])('review request has not been received (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived]],
  ['received and subject recognized', [reviewRequestWasReceived, reviewRequestSubjectWasRecognized]],
  [
    'others rejected',
    [reviewRequestForAPreprintWasReceived, otherReviewRequestForAPreprintWasReceived, otherReviewRequestWasRejected],
  ],
])('review request has not been accepted (%s)', (_case, events) => {
  it('accepts the review request', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasAccepted({
            acceptedAt: input.acceptedAt,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received without a known subject', [reviewRequestWasReceived]],
])('review request subject has not been recognized (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestSubjectHasNotBeenRecognized({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived, reviewRequestWasRejected]],
  ['received without a known subject', [reviewRequestWasReceived, reviewRequestWasRejected]],
])('review request has been rejected (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenRejected({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received', [reviewRequestForAPreprintWasReceived, reviewRequestWasWithdrawn]],
  ['accepted', [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted, otherReviewRequestWasWithdrawn]],
  ['rejected', [reviewRequestForAPreprintWasReceived, reviewRequestWasRejected, reviewRequestWasWithdrawn]],
])('review request has been withdrawn (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted]],
  [
    'received and subject recognized',
    [reviewRequestWasReceived, reviewRequestSubjectWasRecognized, reviewRequestWasAccepted],
  ],
  [
    'shared on the community Slack',
    [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted, reviewRequestWasSharedOnTheCommunitySlack],
  ],
])('review request has already been accepted (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.AcceptReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})
