import { Array, Equal, Option, Tuple } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/ReceiveReviewRequest.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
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

const command = (): fc.Arbitrary<_.Command> =>
  fc.record({
    receivedAt: fc.instant(),
    receivedFrom: fc.url(),
    subject: fc.doi(),
    reviewRequestId: fc.uuid(),
    requester: fc.record({
      name: fc.name(),
      orcidId: fc.option(fc.orcidId(), { nil: undefined }),
      sciProfilesId: fc.option(fc.sciProfilesId(), { nil: undefined }),
      emailAddress: fc.option(fc.emailAddress(), { nil: undefined }),
    }),
  })

describe('foldState', () => {
  it.prop(
    'not yet received',
    [
      fc
        .uuid()
        .chain(reviewRequestId =>
          fc.tuple(
            fc.array(fc.reviewRequestEvent().filter(event => !Equal.equals(event.reviewRequestId, reviewRequestId))),
            fc.constant(reviewRequestId),
          ),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.NotReceived())
    },
    {
      fastCheck: {
        examples: [
          [[[], reviewRequestId]], // no events
          [[[reviewRequestWasSharedOnTheCommunitySlack], reviewRequestId]], // with events
          [[[otherReviewRequestForAPreprintWasReceived], reviewRequestId]], // for other review request
          [[[otherReviewRequestByAPrereviewerWasImported], reviewRequestId]], // for other review request
          [[[otherReviewRequestForAPreprintWasImported], reviewRequestId]], // for other imported review request
        ],
      },
    },
  )

  it.prop(
    'already received',
    [
      fc
        .oneof(
          fc.reviewRequestForAPreprintWasReceived(),
          fc.reviewRequestWasReceived(),
          fc.reviewRequestFromAPreprintServerWasImported(),
        )
        .map(event => Tuple.make(Array.make(event as Events.ReviewRequestEvent), event.reviewRequestId)),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.HasBeenReceived())
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived], reviewRequestId]], // was received
          [[[reviewRequestWasReceived], reviewRequestId]], // was received without a known subject
          [[[reviewRequestForAPreprintWasStarted], reviewRequestId]], // was started
          [[[reviewRequestForADatasetWasStarted], reviewRequestId]], // was started for a dataset
          [[[reviewRequestByAPrereviewerWasImported], reviewRequestId]], // was imported from request by PREreviewer
          [[[reviewRequestForAPreprintWasImported], reviewRequestId]], // was imported
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestForAPreprintWasImported,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
            ],
          ], // other events
          [[[reviewRequestForAPreprintWasReceived, otherReviewRequestForAPreprintWasReceived], reviewRequestId]], // other review request too
        ],
      },
    },
  )
})

describe('decide', () => {
  it.prop('has not been received', [command()], ([command]) => {
    const result = _.decide(new _.NotReceived(), command)

    expect(result).toStrictEqual(
      Option.some(
        new Events.ReviewRequestWasReceived({
          receivedAt: command.receivedAt,
          receivedFrom: command.receivedFrom,
          subject: command.subject,
          reviewRequestId: command.reviewRequestId,
          requester: Option.some(command.requester),
        }),
      ),
    )
  })

  it.prop('has already been received', [command()], ([command]) => {
    const result = _.decide(new _.HasBeenReceived(), command)

    expect(result).toStrictEqual(Option.none())
  })
})
