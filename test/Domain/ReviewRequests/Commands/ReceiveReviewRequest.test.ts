import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/ReceiveReviewRequest.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, EmailAddress, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const preprintId = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const reviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 1 }),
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
  receivedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestForAPreprintWasStarted = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  preprintId,
  reviewRequestId,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
})
const reviewRequestForADatasetWasStarted = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  reviewRequestId,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
})
const otherReviewRequestByAPrereviewerWasImported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  preprintId,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestByAPrereviewerWasImported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  preprintId,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId,
})
const reviewRequestForAPreprintWasImported = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasImported = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})

const input = {
  receivedAt: Temporal.Now.instant(),
  receivedFrom: new URL('http://example.com'),
  subject: Doi.Doi('10.5061/dryad.wstqjq2n3'),
  reviewRequestId,
  requester: {
    name: Name.Name('Josiah Carberry'),
    orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
    emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
  },
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['other events', [reviewRequestWasSharedOnTheCommunitySlack]],
  ['another review request was received', [otherReviewRequestForAPreprintWasReceived]],
  ['another review request was imported from a PREreviewer', [otherReviewRequestByAPrereviewerWasImported]],
  ['another review request was imported', [otherReviewRequestForAPreprintWasImported]],
])('review request has not been received (%s)', (_case, events) => {
  it('receives the review request', () => {
    const { foldState, decide } = _.ReceiveReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasReceived({
            receivedAt: input.receivedAt,
            receivedFrom: input.receivedFrom,
            subject: input.subject,
            reviewRequestId: input.reviewRequestId,
            requester: Option.some(input.requester),
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [reviewRequestForAPreprintWasReceived]],
  ['received without a known subject', [reviewRequestWasReceived]],
  ['started for a preprint', [reviewRequestForAPreprintWasStarted]],
  ['started for a dataset', [reviewRequestForADatasetWasStarted]],
  ['imported from a PREreviewer', [reviewRequestByAPrereviewerWasImported]],
  ['imported from a preprint server', [reviewRequestForAPreprintWasImported]],
  [
    'received, imported and shared',
    [
      reviewRequestForAPreprintWasReceived,
      reviewRequestForAPreprintWasImported,
      reviewRequestWasSharedOnTheCommunitySlack,
    ],
  ],
])('review request already exists (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.ReceiveReviewRequest

    const actual = decide(foldState(events, input), input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})
