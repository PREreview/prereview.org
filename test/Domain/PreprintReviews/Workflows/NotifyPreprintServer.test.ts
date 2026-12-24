import { Effect, Layer, Option, pipe, Result } from 'effect'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/Workflows/NotifyPreprintServer.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import { CoarNotify } from '../../../../src/ExternalApis/index.ts'
import * as FeatureFlags from '../../../../src/FeatureFlags.ts'
import * as PublicUrl from '../../../../src/public-url.ts'
import { Handle, Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('NotifyPreprintServer', () => {
  describe('when the review can be loaded', () => {
    describe('when the message can be sent', () => {
      it.effect.prop(
        'when the feature is enabled',
        [
          fc.origin(),
          fc.oneof(fc.integer(), fc.uuid()),
          fc
            .coarNotifyTargetPreprintId()
            .chain(preprintId =>
              fc.tuple(fc.constant(preprintId), fc.publishedPreprintReview({ preprintId: fc.constant(preprintId) })),
            ),
          fc.uuid(),
        ],
        ([publicUrl, reviewId, [preprintId, review], uuid]) =>
          Effect.gen(function* () {
            const sendMessage = vi.fn<(typeof CoarNotify.CoarNotify.Service)['sendMessage']>(() => Effect.void)

            const actual = yield* pipe(
              _.NotifyPreprintServer(reviewId),
              Effect.provide(Layer.mock(CoarNotify.CoarNotify, { sendMessage })),
              Effect.result,
            )

            expect(actual).toStrictEqual(Result.void)
            expect(sendMessage).toHaveBeenCalledWith(
              {
                id: new URL(`urn:uuid:${uuid}`),
                '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
                type: ['Announce', 'coar-notify:ReviewAction'],
                origin: {
                  id: new URL(`${publicUrl.origin}/`),
                  inbox: new URL(`${publicUrl.origin}/inbox`),
                  type: 'Service',
                },
                target: Option.getOrThrow(Preprints.getCoarNotifyTarget(preprintId)).target,
                context: expect.anything(),
                object: {
                  id: new URL(`${publicUrl.origin}/reviews/${review.id}`),
                  'ietf:cite-as': review.doi,
                  type: ['Page', 'sorg:Review'],
                },
              },
              { contentType: Option.getOrThrow(Preprints.getCoarNotifyTarget(preprintId)).contentType },
            )
          }).pipe(
            Effect.provide([
              FeatureFlags.layer({ sendCoarNotifyMessages: true }),
              Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
              Layer.succeed(PublicUrl.PublicUrl, publicUrl),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )

      it.effect.prop(
        'announces a review of a Ktisis preprint to Ktisis',
        [
          fc.origin(),
          fc.oneof(fc.integer(), fc.uuid()),
          fc
            .ktisisPreprintId()
            .chain(preprintId =>
              fc.tuple(fc.constant(preprintId), fc.publishedPreprintReview({ preprintId: fc.constant(preprintId) })),
            ),
          fc.uuid(),
        ],
        ([publicUrl, reviewId, [preprintId, review], uuid]) =>
          Effect.gen(function* () {
            const sendMessage = vi.fn<(typeof CoarNotify.CoarNotify.Service)['sendMessage']>(() => Effect.void)

            yield* pipe(
              _.NotifyPreprintServer(reviewId),
              Effect.provide(Layer.mock(CoarNotify.CoarNotify, { sendMessage })),
            )

            expect(sendMessage).toHaveBeenCalledWith(
              expect.objectContaining({
                target: {
                  id: new URL('https://ktisis.cut.ac.cy/'),
                  inbox: new URL('https://ktisis.cut.ac.cy/server/ldn/inbox'),
                  type: 'Service',
                },
                context: {
                  id: Handle.toUrl(preprintId.value),
                  'ietf:cite-as': Handle.toUrl(preprintId.value),
                },
              }),
              { contentType: 'application/ld+json' },
            )
          }).pipe(
            Effect.provide([
              FeatureFlags.layer({ sendCoarNotifyMessages: true }),
              Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
              Layer.succeed(PublicUrl.PublicUrl, publicUrl),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )

      it.effect.prop(
        'announces a review of a Preprints.org preprint to Preprints.org as plain JSON',
        [
          fc.origin(),
          fc.oneof(fc.integer(), fc.uuid()),
          fc.publishedPreprintReview({ preprintId: fc.preprintsorgPreprintId() }),
          fc.uuid(),
        ],
        ([publicUrl, reviewId, review, uuid]) =>
          Effect.gen(function* () {
            const sendMessage = vi.fn<(typeof CoarNotify.CoarNotify.Service)['sendMessage']>(() => Effect.void)

            yield* pipe(
              _.NotifyPreprintServer(reviewId),
              Effect.provide(Layer.mock(CoarNotify.CoarNotify, { sendMessage })),
            )

            expect(sendMessage).toHaveBeenCalledWith(
              expect.objectContaining({
                target: {
                  id: new URL('https://www.preprints.org/'),
                  inbox: new URL('https://www.preprints.org/inbox'),
                  type: 'Service',
                },
              }),
              { contentType: 'application/json' },
            )
          }).pipe(
            Effect.provide([
              FeatureFlags.layer({ sendCoarNotifyMessages: true }),
              Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
              Layer.succeed(PublicUrl.PublicUrl, publicUrl),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )

      it.effect.prop(
        'when the feature is sandboxed',
        [fc.origin(), fc.oneof(fc.integer(), fc.uuid()), fc.publishedPreprintReview(), fc.uuid()],
        ([publicUrl, reviewId, review, uuid]) =>
          Effect.gen(function* () {
            const sendMessage = vi.fn<(typeof CoarNotify.CoarNotify.Service)['sendMessage']>(() => Effect.void)

            const actual = yield* pipe(
              _.NotifyPreprintServer(reviewId),
              Effect.provide(Layer.mock(CoarNotify.CoarNotify, { sendMessage })),
              Effect.result,
            )

            expect(actual).toStrictEqual(Result.void)
            expect(sendMessage).toHaveBeenCalledWith(
              {
                id: new URL(`urn:uuid:${uuid}`),
                '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
                type: ['Announce', 'coar-notify:ReviewAction'],
                origin: {
                  id: new URL(`${publicUrl.origin}/`),
                  inbox: new URL(`${publicUrl.origin}/inbox`),
                  type: 'Service',
                },
                target: {
                  id: new URL('https://coar-notify-inbox.fly.dev'),
                  inbox: new URL('https://coar-notify-inbox.fly.dev/inbox'),
                  type: 'Service',
                },
                context: expect.anything(),
                object: {
                  id: new URL(`${publicUrl.origin}/reviews/${review.id}`),
                  'ietf:cite-as': review.doi,
                  type: ['Page', 'sorg:Review'],
                },
              },
              { contentType: 'application/ld+json' },
            )
          }).pipe(
            Effect.provide([
              FeatureFlags.layer({ sendCoarNotifyMessages: 'sandbox' }),
              Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
              Layer.succeed(PublicUrl.PublicUrl, publicUrl),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )
    })

    it.effect.prop(
      "when the message doesn't need to be sent",
      [
        fc.origin(),
        fc.oneof(fc.integer(), fc.uuid()),
        fc.publishedPreprintReview({ preprintId: fc.notACoarNotifyTargetPreprintId() }),
      ],
      ([publicUrl, reviewId, review]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.NotifyPreprintServer(reviewId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(CoarNotify.CoarNotify, {}),
            FeatureFlags.layer({ sendCoarNotifyMessages: true }),
            Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
            Layer.succeed(PublicUrl.PublicUrl, publicUrl),
            Layer.mock(Uuid.GenerateUuid, {}),
          ]),
        ),
    )

    it.effect.prop(
      "when the message can't be sent",
      [
        fc.origin(),
        fc.oneof(
          fc.tuple(fc.constant(true), fc.publishedPreprintReview({ preprintId: fc.coarNotifyTargetPreprintId() })),
          fc.tuple(fc.constant('sandbox'), fc.publishedPreprintReview()),
        ),
        fc.oneof(fc.integer(), fc.uuid()),
        fc.uuid(),
        fc.anything().map(cause => new CoarNotify.UnableToSendCoarNotifyMessage({ cause })),
      ],
      ([publicUrl, [sendCoarNotifyMessages, review], reviewId, uuid, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.NotifyPreprintServer(reviewId), Effect.result)

          expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToNotifyPreprintServer({ cause: error })))
        }).pipe(
          Effect.provide([
            Layer.mock(CoarNotify.CoarNotify, { sendMessage: () => error }),
            FeatureFlags.layer({ sendCoarNotifyMessages }),
            Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
            Layer.succeed(PublicUrl.PublicUrl, publicUrl),
            Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
          ]),
        ),
    )
  })

  it.effect.prop(
    'when the preprint has been withdrawn or is no longer available',
    [
      fc.origin(),
      fc.constantFrom(true, 'sandbox'),
      fc.oneof(fc.integer(), fc.uuid()),
      fc.publishedPreprintReviewOfAnyPreprint().filter(review => review.preprint._tag !== 'AvailablePreprint'),
    ],
    ([publicUrl, sendCoarNotifyMessages, reviewId, review]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyPreprintServer(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.void)
      }).pipe(
        Effect.provide([
          Layer.mock(CoarNotify.CoarNotify, {}),
          FeatureFlags.layer({ sendCoarNotifyMessages }),
          Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
          Layer.succeed(PublicUrl.PublicUrl, publicUrl),
          Layer.mock(Uuid.GenerateUuid, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the review can't be loaded",
    [
      fc.origin(),
      fc.constantFrom(true, 'sandbox'),
      fc.oneof(fc.integer(), fc.uuid()),
      fc.constantFrom(
        new PreprintReviews.PrereviewIsNotFound(),
        new PreprintReviews.PrereviewIsUnavailable({}),
        new PreprintReviews.PrereviewWasRemoved(),
      ),
    ],
    ([publicUrl, sendCoarNotifyMessages, reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyPreprintServer(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToNotifyPreprintServer({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(CoarNotify.CoarNotify, {}),
          FeatureFlags.layer({ sendCoarNotifyMessages }),
          Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => error }),
          Layer.succeed(PublicUrl.PublicUrl, publicUrl),
          Layer.mock(Uuid.GenerateUuid, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the feature is not enabled',
    [fc.origin(), fc.oneof(fc.integer(), fc.uuid())],
    ([publicUrl, reviewId]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyPreprintServer(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.void)
      }).pipe(
        Effect.provide([
          Layer.mock(CoarNotify.CoarNotify, {}),
          FeatureFlags.layer({ sendCoarNotifyMessages: false }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.succeed(PublicUrl.PublicUrl, publicUrl),
          Layer.mock(Uuid.GenerateUuid, {}),
        ]),
      ),
  )
})
