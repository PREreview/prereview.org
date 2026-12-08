import { Effect, Layer, pipe, Result } from 'effect'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import { UnableToHandleCommand } from '../../../src/EventSourcing/Commands.ts'
import { ActorToRequester } from '../../../src/WebApp/Inbox/ActorToRequester.ts'
import * as Inbox from '../../../src/WebApp/Inbox/index.ts'
import * as _ from '../../../src/WebApp/Inbox/ProcessCoarNotifyMessage.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('ProcessCoarNotifyMessage', () => {
  it.effect.prop(
    'when the command can be completed',
    [
      fc.coarNotifyRequestReview({ objectCiteAs: fc.oneof(fc.preprintDoi(), fc.datasetDoi()) }),
      fc.uuid(),
      fc.instant(),
    ],
    ([message, messageId, receivedAt]) =>
      Effect.gen(function* () {
        const receiveReviewRequest = vi.fn<
          (typeof ReviewRequests.ReviewRequestCommands.Service)['receiveReviewRequest']
        >(() => Effect.void)

        const actual = yield* pipe(
          _.ProcessCoarNotifyMessage({ message, messageId, receivedAt }),
          Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { receiveReviewRequest })),
          Effect.result,
        )

        expect(actual).toStrictEqual(Result.void)
        expect(receiveReviewRequest).toHaveBeenCalledWith({
          receivedAt,
          receivedFrom: message.origin.id,
          subject: message.object['ietf:cite-as'],
          reviewRequestId: messageId,
          requester: ActorToRequester(message.actor),
        })
      }),
  )

  it.effect.prop(
    "when the command can't be completed",
    [
      fc.coarNotifyRequestReview({ objectCiteAs: fc.oneof(fc.preprintDoi(), fc.datasetDoi()) }),
      fc.uuid(),
      fc.instant(),
      fc.anything().map(cause => new UnableToHandleCommand({ cause })),
    ],
    ([message, messageId, receivedAt, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessCoarNotifyMessage({ message, messageId, receivedAt }), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new Inbox.FailedToProcessRequestReview({ cause: error })))
      }).pipe(Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { receiveReviewRequest: () => error }))),
  )

  it.effect.prop(
    'when the DOI is not for a preprint or a dataset',
    [fc.coarNotifyRequestReview({ objectCiteAs: fc.nonPreprintOrDatasetDoi() }), fc.uuid(), fc.instant()],
    ([message, messageId, receivedAt]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessCoarNotifyMessage({ message, messageId, receivedAt }), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new Inbox.RejectedRequestReview()))
      }).pipe(Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, {}))),
  )
})
