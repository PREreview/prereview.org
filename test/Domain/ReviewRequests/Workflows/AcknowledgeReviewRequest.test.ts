import { Effect, Layer, pipe, Result } from 'effect'
import {
  FailedToAcknowledgeReviewRequest,
  ReviewRequestCannotBeAcknowledged,
  ReviewRequestCommands,
  ReviewRequestHasBeenRejected,
  ReviewRequestHasNotBeenAccepted,
  ReviewRequestIsUnavailable,
  ReviewRequests,
  ReviewRequestWasAlreadyAcknowledged,
  UnknownReviewRequest,
} from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Workflows/AcknowledgeReviewRequest.ts'
import { UnableToHandleCommand } from '../../../../src/EventSourcing/Commands.ts'
import { Nodemailer } from '../../../../src/ExternalApis/index.ts'
import { Email } from '../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('AcknowledgeReviewRequest', () => {
  describe('when the request can be acknowledged', () => {
    it.effect.prop(
      'when the command can be completed',
      [fc.uuid(), fc.reviewRequestToAcknowledge()],
      ([reviewRequestId, reviewRequest]) =>
        Effect.gen(function* () {
          const acknowledgeReviewRequest = vi.fn<(typeof Email.Email.Service)['acknowledgeReviewRequest']>(
            () => Effect.void,
          )

          const actual = yield* pipe(
            _.AcknowledgeReviewRequest(reviewRequestId),
            Effect.provide(Layer.mock(Email.Email, { acknowledgeReviewRequest })),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(acknowledgeReviewRequest).toHaveBeenCalledWith({
            requester: reviewRequest.requester,
            subject: reviewRequest.preprint,
          })
        }).pipe(
          Effect.provide([
            Layer.mock(ReviewRequestCommands, { recordEmailSentToAcknowledgeReviewRequest: () => Effect.void }),
            Layer.mock(ReviewRequests, { getReviewRequestToAcknowledge: () => Effect.succeed(reviewRequest) }),
          ]),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [fc.uuid(), fc.reviewRequestToAcknowledge(), fc.anything().map(cause => new UnableToHandleCommand({ cause }))],
      ([reviewRequestId, reviewRequest, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.AcknowledgeReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(Result.fail(new FailedToAcknowledgeReviewRequest({ cause: error })))
        }).pipe(
          Effect.provide([
            Layer.mock(Email.Email, { acknowledgeReviewRequest: () => Effect.void }),
            Layer.mock(ReviewRequestCommands, { recordEmailSentToAcknowledgeReviewRequest: () => error }),
            Layer.mock(ReviewRequests, { getReviewRequestToAcknowledge: () => Effect.succeed(reviewRequest) }),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the acknowledgement can't be sent",
    [
      fc.uuid(),
      fc.reviewRequestToAcknowledge(),
      fc.anything().map(cause => new Nodemailer.UnableToSendEmail({ cause })),
    ],
    ([reviewRequestId, reviewRequest, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.AcknowledgeReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToAcknowledgeReviewRequest({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(Email.Email, { acknowledgeReviewRequest: () => error }),
          Layer.mock(ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToAcknowledge: () => Effect.succeed(reviewRequest) }),
        ]),
      ),
  )

  it.effect.prop(
    "when the request doesn't need to acknowledged",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new ReviewRequestCannotBeAcknowledged({ cause }),
            new ReviewRequestWasAlreadyAcknowledged({ cause }),
          ),
        ),
    ],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.AcknowledgeReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.void)
      }).pipe(
        Effect.provide([
          Layer.mock(Email.Email, {}),
          Layer.mock(ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToAcknowledge: () => error }),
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
          fc.constantFrom(
            new ReviewRequestHasBeenRejected({ cause }),
            new ReviewRequestHasNotBeenAccepted({ cause }),
            new UnknownReviewRequest({ cause }),
            new ReviewRequestIsUnavailable({ cause }),
          ),
        ),
    ],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.AcknowledgeReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToAcknowledgeReviewRequest({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(Email.Email, {}),
          Layer.mock(ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToAcknowledge: () => error }),
        ]),
      ),
  )
})
