import { Temporal } from '@js-temporal/polyfill'
import { Array, Option, Predicate, Result, Tuple } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Queries/GetReceivedReviewRequest.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, Name, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const reviewRequestForAPreprintWasReceived1 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasReceived2 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Jean-Baptiste Botul') }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasReceived = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestForAPreprintWasAccepted1 = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasAccepted2 = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ minutes: 10 }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const reviewRequestWasRejected1 = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
  reason: 'not-a-preprint',
})
const reviewRequestWasRejected2 = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ minutes: 10 }),
  reviewRequestId,
  reason: 'unknown-preprint',
})
const otherReviewRequestWasRejected = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
  reason: 'not-a-preprint',
})
const reviewRequestWasSharedOnTheCommunitySlack = new Events.ReviewRequestWasSharedOnTheCommunitySlack({
  channelId: Slack.ChannelId.make('C123ABC456'),
  messageTimestamp: Slack.Timestamp.make('1401383885.000061'),
  reviewRequestId,
})

describe('GetReceivedReviewRequest', () => {
  it.prop(
    'not received',
    [
      fc.array(
        fc
          .reviewRequestEvent()
          .filter(
            Predicate.not(
              Predicate.or(
                Predicate.isTagged('ReviewRequestForAPreprintWasReceived'),
                Predicate.or(
                  Predicate.isTagged('ReviewRequestForADatasetWasReceived'),
                  Predicate.isTagged('ReviewRequestWasReceived'),
                ),
              ),
            ),
          ),
      ),
      fc.uuid(),
    ],
    ([events, reviewRequestId]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId })

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
    },
    {
      fastCheck: {
        examples: [
          [[], reviewRequestId], // no events
          [[reviewRequestForAPreprintWasAccepted1, reviewRequestWasSharedOnTheCommunitySlack], reviewRequestId], // with events
          [[otherReviewRequestForAPreprintWasReceived], reviewRequestId], // with events for other dataset review
        ],
      },
    },
  )

  it.prop(
    'has been accepted',
    [
      fc
        .tuple(
          fc.oneof(
            fc.reviewRequestForAPreprintOrDatasetWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
            fc.reviewRequestWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          ),
          fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, accepted]) =>
          Tuple.make(Array.make(received, accepted as Events.ReviewRequestEvent), reviewRequestId),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId })

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenAccepted({})))
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1], reviewRequestId]], // accepted
          [
            [
              [
                reviewRequestForAPreprintWasAccepted1,
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted2,
                reviewRequestForAPreprintWasReceived2,
              ],
              reviewRequestId,
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted1,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestWasRejected,
              ],
              reviewRequestId,
            ],
          ], // other requests
        ],
      },
    },
  )

  it.prop(
    'has been rejected',
    [
      fc
        .tuple(
          fc.oneof(
            fc.reviewRequestForAPreprintOrDatasetWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
            fc.reviewRequestWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          ),
          fc.reviewRequestWasRejected({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, rejected]) =>
          Tuple.make(Array.make(received, rejected as Events.ReviewRequestEvent), reviewRequestId),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId })

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenRejected({})))
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived1, reviewRequestWasRejected1], reviewRequestId]], // rejected
          [
            [
              [
                reviewRequestWasRejected1,
                reviewRequestForAPreprintWasReceived1,
                reviewRequestWasRejected2,
                reviewRequestForAPreprintWasReceived2,
              ],
              reviewRequestId,
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestWasRejected1,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestForAPreprintWasAccepted,
              ],
              reviewRequestId,
            ],
          ], // other requests
        ],
      },
    },
  )

  it.prop(
    'not accepted or rejected',
    [
      fc
        .indeterminatePreprintIdWithDoi()
        .chain(preprintId =>
          fc.tuple(
            fc.constant(preprintId),
            fc.reviewRequestForAPreprintWasReceived({ preprintId: fc.constant(preprintId) }),
          ),
        )
        .map(([preprintId, received]) =>
          Tuple.make(Array.make(received as Events.ReviewRequestEvent), {
            id: received.reviewRequestId,
            subject: preprintId.value,
          }),
        ),
    ],
    ([[events, expected]]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId: expected.id })

      expect(actual).toStrictEqual(Result.succeed(expected))
    },
    {
      fastCheck: {
        examples: [
          [
            [
              [reviewRequestForAPreprintWasReceived1],
              { id: reviewRequestForAPreprintWasReceived1.reviewRequestId, subject: preprintId.value },
            ],
          ], // was received
          [
            [
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasReceived2],
              { id: reviewRequestForAPreprintWasReceived2.reviewRequestId, subject: preprintId.value },
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestWasSharedOnTheCommunitySlack,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestForAPreprintWasAccepted,
                otherReviewRequestForAPreprintWasReceived,
              ],
              { id: reviewRequestForAPreprintWasReceived1.reviewRequestId, subject: preprintId.value },
            ],
          ], // with other events
        ],
      },
    },
  )

  it.prop(
    'received for a dataset and not accepted or rejected',
    [
      fc.reviewRequestForADatasetWasReceived().map(received =>
        Tuple.make(Array.make(received as Events.ReviewRequestEvent), {
          id: received.reviewRequestId,
          subject: received.datasetId.value,
        }),
      ),
    ],
    ([[events, expected]]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId: expected.id })

      expect(actual).toStrictEqual(Result.succeed(expected))
    },
  )

  it.prop(
    'received without a known subject and not accepted or rejected',
    [
      fc.reviewRequestWasReceived().map(received =>
        Tuple.make(Array.make(received as Events.ReviewRequestEvent), {
          id: received.reviewRequestId,
          subject: received.subject,
        }),
      ),
    ],
    ([[events, expected]]) => {
      const actual = _.GetReceivedReviewRequest.query(events, { reviewRequestId: expected.id })

      expect(actual).toStrictEqual(Result.succeed(expected))
    },
  )
})
