import { Effect, Layer, pipe, Result } from 'effect'
import { ReviewRequests } from '../../../src/Domain/ReviewRequests/index.ts'
import { UnableToHandleCommand } from '../../../src/EventSourcing/Commands.ts'
import { isDoi } from '../../../src/types/Doi.ts'
import * as Handle from '../../../src/types/Handle.ts'
import { ActorToRequester } from '../../../src/WebApp/Inbox/ActorToRequester.ts'
import * as Inbox from '../../../src/WebApp/Inbox/index.ts'
import * as _ from '../../../src/WebApp/Inbox/ProcessCoarNotifyMessage.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('ProcessCoarNotifyMessage', () => {
  it.effect.prop(
    'when the command can be completed',
    [
      fc.coarNotifyRequestReview({
        objectCiteAs: fc.oneof(
          fc.preprintDoi(),
          fc.datasetDoi(),
          fc.ktisisPreprintId().map(id => id.value),
        ),
      }),
      fc.uuid(),
      fc.instant(),
    ],
    ([message, messageId, receivedAt]) =>
      Effect.gen(function* () {
        const receiveReviewRequest = vi.fn<(typeof ReviewRequests.Service)['receiveReviewRequest']>(() => Effect.void)

        const actual = yield* pipe(
          _.ProcessCoarNotifyMessage({ message, messageId, receivedAt }),
          Effect.provide(Layer.mock(ReviewRequests, { receiveReviewRequest })),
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
      }).pipe(Effect.provide(Layer.mock(ReviewRequests, { receiveReviewRequest: () => error }))),
  )

  it.effect.prop(
    'when the DOI is not for a preprint or a dataset',
    [fc.coarNotifyRequestReview({ objectCiteAs: fc.nonPreprintOrDatasetDoi() }), fc.uuid(), fc.instant()],
    ([message, messageId, receivedAt]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessCoarNotifyMessage({ message, messageId, receivedAt }), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new Inbox.RejectedRequestReview()))
      }).pipe(Effect.provide(Layer.mock(ReviewRequests, {}))),
  )

  it.effect.prop(
    'when the handle is not for a Ktisis preprint',
    [
      fc.coarNotifyRequestReview({
        objectCiteAs: fc.handle().filter(handle => !Handle.hasPrefix('20.500.14279')(handle) && !isDoi(handle)),
      }),
      fc.uuid(),
      fc.instant(),
    ],
    ([message, messageId, receivedAt]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessCoarNotifyMessage({ message, messageId, receivedAt }), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new Inbox.RejectedRequestReview()))
      }).pipe(Effect.provide(Layer.mock(ReviewRequests, {}))),
  )
})
