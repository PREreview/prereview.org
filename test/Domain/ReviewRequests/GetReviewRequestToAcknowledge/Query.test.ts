import { Temporal } from '@js-temporal/polyfill'
import { Array, Match, Option, Predicate, Result, Tuple } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestToAcknowledge/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, EmailAddress, Name, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const reviewRequestForAPreprintWasReceived1 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({
    name: Name.Name('Josiah Carberry'),
    emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
  }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasReceived2 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({
    name: Name.Name('Jean-Baptiste Botul'),
    emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
  }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasReceived3 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some({ name: Name.Name('Arne Saknussemm') }),
  reviewRequestId,
})
const reviewRequestForAPreprintWasReceived4 = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: Temporal.Now.instant().subtract({ minutes: 20 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.none(),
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
const emailToAcknowledgeAReviewRequestWasSent = new Events.EmailToAcknowledgeAReviewRequestWasSent({
  sentAt: Temporal.Now.instant().subtract({ minutes: 5 }),
  reviewRequestId,
})
const otherReviewRequestForAPreprintWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
})
const otherEmailToAcknowledgeAReviewRequestWasSent = new Events.EmailToAcknowledgeAReviewRequestWasSent({
  sentAt: Temporal.Now.instant().subtract({ minutes: 5 }),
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

describe('Query', () => {
  it.prop(
    'not received',
    [
      fc.array(
        fc
          .event()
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
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
    },
    {
      fastCheck: {
        examples: [
          [[], reviewRequestId], // no events
          [[reviewRequestForAPreprintWasAccepted1, emailToAcknowledgeAReviewRequestWasSent], reviewRequestId], // with events
          [[otherReviewRequestForAPreprintWasReceived], reviewRequestId], // with events for other dataset review
        ],
      },
    },
  )

  it.prop(
    'has been rejected',
    [
      fc
        .tuple(
          fc.reviewRequestForAPreprintOrDatasetWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasRejected({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, rejected]) =>
          Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, rejected), reviewRequestId),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.Query.query(events, reviewRequestId)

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
                emailToAcknowledgeAReviewRequestWasSent,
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
        .reviewRequestForAPreprintWasReceived()
        .map(received => Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received), received.reviewRequestId)),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasNotBeenAccepted({})))
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived1], reviewRequestForAPreprintWasReceived1.reviewRequestId]], // was received
          [
            [
              [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasReceived2],
              reviewRequestForAPreprintWasReceived2.reviewRequestId,
            ],
          ], // multiple times
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestWasSharedOnTheCommunitySlack,
                emailToAcknowledgeAReviewRequestWasSent,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestWasRejected,
              ],
              reviewRequestForAPreprintWasReceived1.reviewRequestId,
            ],
          ], // with other events
        ],
      },
    },
  )

  it.prop(
    'already sent',
    [
      fc
        .tuple(
          fc.reviewRequestForAPreprintOrDatasetWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
          fc.emailToAcknowledgeAReviewRequestWasSent({ reviewRequestId: fc.constant(reviewRequestId) }),
        )
        .map(([received, accepted, sent]) =>
          Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, accepted, sent), reviewRequestId),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const actual = _.Query.query(events, reviewRequestId)

      expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestWasAlreadyAcknowledged({})))
    },
    {
      fastCheck: {
        examples: [
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted1,
                emailToAcknowledgeAReviewRequestWasSent,
              ],
              reviewRequestId,
            ],
          ], // already sent
          [
            [
              [
                reviewRequestForAPreprintWasReceived1,
                reviewRequestForAPreprintWasAccepted1,
                emailToAcknowledgeAReviewRequestWasSent,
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

  describe('not yet sent', () => {
    it.prop(
      'cannot contact',
      [
        fc
          .tuple(
            fc.reviewRequestForAPreprintOrDatasetWasReceived({
              reviewRequestId: fc.constant(reviewRequestId),
              requester: fc.maybe(fc.record({ name: fc.name() })),
            }),
            fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
          )
          .map(([received, accepted]) =>
            Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, accepted), reviewRequestId),
          ),
      ],
      ([[events, reviewRequestId]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestCannotBeAcknowledged({})))
      },
      {
        fastCheck: {
          examples: [
            [[[reviewRequestForAPreprintWasReceived3, reviewRequestForAPreprintWasAccepted1], reviewRequestId]], // without an email address
            [[[reviewRequestForAPreprintWasReceived4, reviewRequestForAPreprintWasAccepted1], reviewRequestId]], // without a requester
            [
              [
                [
                  reviewRequestForAPreprintWasAccepted1,
                  reviewRequestForAPreprintWasReceived1,
                  reviewRequestForAPreprintWasAccepted2,
                  reviewRequestForAPreprintWasReceived3,
                ],
                reviewRequestId,
              ],
            ], // multiple times
            [
              [
                [
                  reviewRequestForAPreprintWasReceived3,
                  reviewRequestForAPreprintWasAccepted1,
                  otherReviewRequestForAPreprintWasReceived,
                  otherReviewRequestForAPreprintWasAccepted,
                  otherEmailToAcknowledgeAReviewRequestWasSent,
                ],
                reviewRequestId,
              ],
            ], // other requests
          ],
        },
      },
    )

    it.prop(
      'can contact',
      [
        fc
          .record({ name: fc.name(), emailAddress: fc.emailAddress() })
          .chain(requester =>
            fc.tuple(
              fc.constant(requester),
              fc.reviewRequestForAPreprintWasReceived({
                reviewRequestId: fc.constant(reviewRequestId),
                requester: fc.some(fc.constant(requester)),
              }),
              fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
            ),
          )
          .map(([requester, received, accepted]) =>
            Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, accepted), reviewRequestId, {
              _tag: 'ReviewRequestForAPreprintToAcknowledge' as const,
              requester,
              preprintId: received.preprintId,
            }),
          ),
      ],
      ([[events, reviewRequestId, expected]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(Result.succeed(expected))
      },
      {
        fastCheck: {
          examples: [
            [
              [
                [reviewRequestForAPreprintWasReceived1, reviewRequestForAPreprintWasAccepted1],
                reviewRequestId,
                {
                  _tag: 'ReviewRequestForAPreprintToAcknowledge',
                  requester: {
                    name: Name.Name('Josiah Carberry'),
                    emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
                  },
                  preprintId: reviewRequestForAPreprintWasReceived1.preprintId,
                },
              ],
            ], // accepted
            [
              [
                [
                  reviewRequestForAPreprintWasAccepted1,
                  reviewRequestForAPreprintWasReceived1,
                  reviewRequestForAPreprintWasAccepted2,
                  reviewRequestForAPreprintWasReceived2,
                ],
                reviewRequestId,
                {
                  _tag: 'ReviewRequestForAPreprintToAcknowledge',
                  requester: {
                    name: Name.Name('Jean-Baptiste Botul'),
                    emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
                  },
                  preprintId: reviewRequestForAPreprintWasReceived2.preprintId,
                },
              ],
            ], // multiple times
            [
              [
                [
                  reviewRequestForAPreprintWasReceived1,
                  reviewRequestForAPreprintWasAccepted1,
                  otherReviewRequestForAPreprintWasReceived,
                  otherReviewRequestForAPreprintWasAccepted,
                  otherEmailToAcknowledgeAReviewRequestWasSent,
                ],
                reviewRequestId,
                {
                  _tag: 'ReviewRequestForAPreprintToAcknowledge',
                  requester: {
                    name: Name.Name('Josiah Carberry'),
                    emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
                  },
                  preprintId: reviewRequestForAPreprintWasReceived1.preprintId,
                },
              ],
            ], // other requests
          ],
        },
      },
    )

    it.prop(
      'can contact (dataset)',
      [
        fc
          .record({ name: fc.name(), emailAddress: fc.emailAddress() })
          .chain(requester =>
            fc.tuple(
              fc.constant(requester),
              fc.reviewRequestForADatasetWasReceived({
                reviewRequestId: fc.constant(reviewRequestId),
                requester: fc.some(fc.constant(requester)),
              }),
              fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
            ),
          )
          .map(([requester, received, accepted]) =>
            Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, accepted), reviewRequestId, {
              _tag: 'ReviewRequestForADatasetToAcknowledge' as const,
              requester,
              datasetId: received.datasetId,
            }),
          ),
      ],
      ([[events, reviewRequestId, expected]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(Result.succeed(expected))
      },
    )

    it.prop(
      'can contact (recognized subject)',
      [
        fc
          .record({ name: fc.name(), emailAddress: fc.emailAddress() })
          .chain(requester =>
            fc.tuple(
              fc.constant(requester),
              fc.reviewRequestWasReceived({
                reviewRequestId: fc.constant(reviewRequestId),
                requester: fc.some(fc.constant(requester)),
              }),
              fc.reviewRequestSubjectWasRecognized({ reviewRequestId: fc.constant(reviewRequestId) }),
              fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
            ),
          )
          .map(([requester, received, recognized, accepted]) =>
            Tuple.make(
              Array.make<Array.NonEmptyArray<Events.Event>>(received, recognized, accepted),
              reviewRequestId,
              Match.value(recognized.subject).pipe(
                Match.discriminatorsExhaustive('type')({
                  preprint: ({ id }): _.ReviewRequestToAcknowledgeDetails => ({
                    _tag: 'ReviewRequestForAPreprintToAcknowledge',
                    requester,
                    preprintId: id,
                  }),
                  dataset: ({ id }): _.ReviewRequestToAcknowledgeDetails => ({
                    _tag: 'ReviewRequestForADatasetToAcknowledge',
                    requester,
                    datasetId: id,
                  }),
                }),
              ),
            ),
          ),
      ],
      ([[events, reviewRequestId, expected]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(Result.succeed(expected))
      },
    )

    it.prop(
      'subject not recognized',
      [
        fc
          .tuple(
            fc.reviewRequestWasReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
            fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
          )
          .map(([received, accepted]) =>
            Tuple.make(Array.make<Array.NonEmptyArray<Events.Event>>(received, accepted), reviewRequestId),
          ),
      ],
      ([[events, reviewRequestId]]) => {
        const actual = _.Query.query(events, reviewRequestId)

        expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestSubjectHasNotBeenRecognized({})))
      },
    )
  })
})
