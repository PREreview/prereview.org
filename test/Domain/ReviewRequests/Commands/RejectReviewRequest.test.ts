import { Temporal } from '@js-temporal/polyfill'
import { Array, Equal, Option, Result, Tuple } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/RejectReviewRequest.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Slack } from '../../../../src/ExternalApis/index.ts'
import { Doi, Name, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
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
  reason: 'not-a-preprint',
})
const otherReviewRequestWasRejected = new Events.ReviewRequestWasRejected({
  rejectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId: otherReviewRequestId,
  reason: 'unknown-preprint',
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

const reviewRequestReceived = (
  args: Parameters<typeof fc.reviewRequestWasReceived>[0] = {},
): fc.Arbitrary<
  | Events.ReviewRequestForAPreprintWasReceived
  | Events.ReviewRequestForADatasetWasReceived
  | Events.ReviewRequestWasReceived
> => fc.oneof(fc.reviewRequestForAPreprintOrDatasetWasReceived(args), fc.reviewRequestWasReceived(args))

const command = (): fc.Arbitrary<_.Command> =>
  fc.record({
    rejectedAt: fc.instant(),
    reviewRequestId: fc.uuid(),
    reason: fc.constantFrom(
      'not-a-preprint',
      'unknown-preprint',
      'not-a-dataset',
      'unknown-dataset',
      'unknown-work',
      'unsupported-work',
    ),
  })

describe('foldState', () => {
  it.prop(
    'not received',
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
          [[[reviewRequestWasRejected], reviewRequestId]], // with events
          [[[otherReviewRequestForAPreprintWasReceived], reviewRequestId]], // for other review request
        ],
      },
    },
  )

  it.prop(
    'not yet rejected',
    [
      reviewRequestReceived().map(received =>
        Tuple.make(Array.of<Events.ReviewRequestEvent>(received), received.reviewRequestId),
      ),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.NotRejected())
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived], reviewRequestId]], // not rejected
          [[[reviewRequestWasReceived], reviewRequestId]], // subject not recognized
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestWasRejected,
              ],
              reviewRequestId,
            ],
          ], // for other review request
        ],
      },
    },
  )

  it.prop(
    'already withdrawn',
    [
      fc
        .uuid()
        .chain(reviewRequestId =>
          fc
            .tuple(
              reviewRequestReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
              fc.reviewRequestWasWithdrawn({ reviewRequestId: fc.constant(reviewRequestId) }),
            )
            .map(events =>
              Tuple.make(
                Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(...events),
                events[0].reviewRequestId,
              ),
            ),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.HasBeenWithdrawn())
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived, reviewRequestWasWithdrawn], reviewRequestId]], // was withdrawn
          [[[reviewRequestWasReceived, reviewRequestWasWithdrawn], reviewRequestId]], // subject not recognized
          [
            [
              [reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted, reviewRequestWasWithdrawn],
              reviewRequestId,
            ],
          ], // was withdrawn after being accepted
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasWithdrawn,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
            ],
          ], // other events
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasWithdrawn,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestWasWithdrawn,
              ],
              reviewRequestId,
            ],
          ], // other review request too
        ],
      },
    },
  )

  it.prop(
    'already accepted',
    [
      fc
        .uuid()
        .chain(reviewRequestId =>
          fc
            .tuple(
              reviewRequestReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
              fc.reviewRequestWasAccepted({ reviewRequestId: fc.constant(reviewRequestId) }),
            )
            .map(events =>
              Tuple.make(
                Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(...events),
                events[0].reviewRequestId,
              ),
            ),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.HasBeenAccepted())
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived, reviewRequestWasAccepted], reviewRequestId]], // was accepted
          [[[reviewRequestWasReceived, reviewRequestWasAccepted], reviewRequestId]], // subject recognized
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasAccepted,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
            ],
          ], // other events
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasAccepted,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestForAPreprintWasAccepted,
              ],
              reviewRequestId,
            ],
          ], // other review request too
        ],
      },
    },
  )

  it.prop(
    'already rejected',
    [
      fc
        .uuid()
        .chain(reviewRequestId =>
          fc
            .tuple(
              reviewRequestReceived({ reviewRequestId: fc.constant(reviewRequestId) }),
              fc.reviewRequestWasRejected({ reviewRequestId: fc.constant(reviewRequestId) }),
            )
            .map(events =>
              Tuple.make(
                Array.make<Array.NonEmptyArray<Events.ReviewRequestEvent>>(...events),
                events[0].reviewRequestId,
              ),
            ),
        ),
    ],
    ([[events, reviewRequestId]]) => {
      const state = _.foldState(events, reviewRequestId)

      expect(state).toStrictEqual(new _.HasBeenRejected())
    },
    {
      fastCheck: {
        examples: [
          [[[reviewRequestForAPreprintWasReceived, reviewRequestWasRejected], reviewRequestId]], // was rejected
          [[[reviewRequestWasReceived, reviewRequestWasRejected], reviewRequestId]], // subject not recognized
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasRejected,
                reviewRequestWasSharedOnTheCommunitySlack,
              ],
              reviewRequestId,
            ],
          ], // other events
          [
            [
              [
                reviewRequestForAPreprintWasReceived,
                reviewRequestWasRejected,
                otherReviewRequestForAPreprintWasReceived,
                otherReviewRequestWasRejected,
              ],
              reviewRequestId,
            ],
          ], // other review request too
        ],
      },
    },
  )
})

describe('decide', () => {
  it.prop('has not been received', [command()], ([command]) => {
    const result = _.decide(new _.NotReceived(), command)

    expect(result).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
  })

  it.prop('has not been rejected', [command()], ([command]) => {
    const result = _.decide(new _.NotRejected(), command)

    expect(result).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasRejected({
            rejectedAt: command.rejectedAt,
            reviewRequestId: command.reviewRequestId,
            reason: command.reason,
          }),
        ),
      ),
    )
  })

  it.prop('has already been accepted', [command()], ([command]) => {
    const result = _.decide(new _.HasBeenAccepted(), command)

    expect(result).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenAccepted({})))
  })

  it.prop('has already been withdrawn', [command()], ([command]) => {
    const result = _.decide(new _.HasBeenWithdrawn(), command)

    expect(result).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({})))
  })

  it.prop('has already been rejected', [command()], ([command]) => {
    const result = _.decide(new _.HasBeenRejected(), command)

    expect(result).toStrictEqual(Result.succeed(Option.none()))
  })
})
