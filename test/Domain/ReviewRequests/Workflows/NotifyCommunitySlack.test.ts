import { Effect, Layer, pipe, Result } from 'effect'
import { ReviewRequestIsUnavailable } from '../../../../src/Domain/ReviewRequests/GetReviewRequestToShareOnTheCommunitySlack/Types.ts'
import {
  FailedToNotifyCommunitySlack,
  ReviewRequestCommands,
  ReviewRequests,
  UnknownReviewRequest,
} from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Workflows/NotifyCommunitySlack.ts'
import { UnableToHandleCommand } from '../../../../src/EventSourcing/Commands.ts'
import { CommunitySlack } from '../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('NotifyCommunitySlack', () => {
  describe('when the request can be shared', () => {
    it.effect.prop(
      'when the command can be completed (preprint)',
      [
        fc.uuid(),
        fc.reviewRequestForAPreprintToShareOnTheCommunitySlack(),
        fc.record({ channelId: fc.slackChannelId(), messageTimestamp: fc.slackTimestamp() }),
      ],
      ([reviewRequestId, reviewRequest, response]) =>
        Effect.gen(function* () {
          const sharePreprintReviewRequest = vi.fn<
            (typeof CommunitySlack.CommunitySlack.Service)['sharePreprintReviewRequest']
          >(() => Effect.succeed(response))
          const recordReviewRequestSharedOnTheCommunitySlack = vi.fn<
            (typeof ReviewRequestCommands.Service)['recordReviewRequestSharedOnTheCommunitySlack']
          >(() => Effect.void)

          const actual = yield* pipe(
            _.NotifyCommunitySlack(reviewRequestId),
            Effect.provide([
              Layer.mock(CommunitySlack.CommunitySlack, { sharePreprintReviewRequest }),
              Layer.mock(ReviewRequestCommands, { recordReviewRequestSharedOnTheCommunitySlack }),
            ]),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(sharePreprintReviewRequest).toHaveBeenCalledWith(reviewRequest)
          expect(recordReviewRequestSharedOnTheCommunitySlack).toHaveBeenCalledWith({ ...response, reviewRequestId })
        }).pipe(
          Effect.provide(
            Layer.mock(ReviewRequests, {
              getReviewRequestToShareOnTheCommunitySlack: () => Effect.succeed(reviewRequest),
            }),
          ),
        ),
    )

    it.effect.prop(
      'when the command can be completed (dataset)',
      [
        fc.uuid(),
        fc.reviewRequestForADatasetToShareOnTheCommunitySlack(),
        fc.record({ channelId: fc.slackChannelId(), messageTimestamp: fc.slackTimestamp() }),
      ],
      ([reviewRequestId, reviewRequest, response]) =>
        Effect.gen(function* () {
          const shareDatasetReviewRequest = vi.fn<
            (typeof CommunitySlack.CommunitySlack.Service)['shareDatasetReviewRequest']
          >(() => Effect.succeed(response))
          const recordReviewRequestSharedOnTheCommunitySlack = vi.fn<
            (typeof ReviewRequestCommands.Service)['recordReviewRequestSharedOnTheCommunitySlack']
          >(() => Effect.void)

          const actual = yield* pipe(
            _.NotifyCommunitySlack(reviewRequestId),
            Effect.provide([
              Layer.mock(CommunitySlack.CommunitySlack, { shareDatasetReviewRequest }),
              Layer.mock(ReviewRequestCommands, { recordReviewRequestSharedOnTheCommunitySlack }),
            ]),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(shareDatasetReviewRequest).toHaveBeenCalledWith(reviewRequest)
          expect(recordReviewRequestSharedOnTheCommunitySlack).toHaveBeenCalledWith({ ...response, reviewRequestId })
        }).pipe(
          Effect.provide(
            Layer.mock(ReviewRequests, {
              getReviewRequestToShareOnTheCommunitySlack: () => Effect.succeed(reviewRequest),
            }),
          ),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.reviewRequestForAPreprintToShareOnTheCommunitySlack(),
        fc.record({ channelId: fc.slackChannelId(), messageTimestamp: fc.slackTimestamp() }),
        fc.anything().map(cause => new UnableToHandleCommand({ cause })),
      ],
      ([reviewRequestId, reviewRequest, response, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.NotifyCommunitySlack(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(Result.fail(new FailedToNotifyCommunitySlack({ cause: error })))
        }).pipe(
          Effect.provide([
            Layer.mock(CommunitySlack.CommunitySlack, { sharePreprintReviewRequest: () => Effect.succeed(response) }),
            Layer.mock(ReviewRequestCommands, { recordReviewRequestSharedOnTheCommunitySlack: () => error }),
            Layer.mock(ReviewRequests, {
              getReviewRequestToShareOnTheCommunitySlack: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the request can't be shared",
    [
      fc.uuid(),
      fc.reviewRequestForAPreprintToShareOnTheCommunitySlack(),
      fc.anything().map(cause => new CommunitySlack.FailedToSharePreprintReviewRequest({ cause })),
    ],
    ([reviewRequestId, reviewRequest, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyCommunitySlack(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToNotifyCommunitySlack({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(CommunitySlack.CommunitySlack, { sharePreprintReviewRequest: () => error }),
          Layer.mock(ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests, {
            getReviewRequestToShareOnTheCommunitySlack: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the review request can't be loaded",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(new UnknownReviewRequest({ cause }), new ReviewRequestIsUnavailable({ cause })),
        ),
    ],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyCommunitySlack(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToNotifyCommunitySlack({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(CommunitySlack.CommunitySlack, {}),
          Layer.mock(ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToShareOnTheCommunitySlack: () => error }),
        ]),
      ),
  )
})
