import { Effect, Layer } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/PublishedPage/index.ts'
import * as Routes from '../../../src/routes.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('PublishedPage', () => {
  it.effect.prop(
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const hasReviewRequestBeenPublished = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['hasReviewRequestBeenPublished']
        >(() => Effect.succeed(true))

        const actual = yield* Effect.provide(
          _.PublishedPage({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequests, { hasReviewRequestBeenPublished }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewPublished.href({ reviewRequestId }),
          status: StatusCodes.OK,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
        expect(hasReviewRequestBeenPublished).toHaveBeenCalledWith({ reviewRequestId, requesterId: user.orcid })
      }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.succeed(LoggedInUser, user)])),
  )

  it.effect.prop(
    "when the request hasn't been published",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.PublishedPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, { hasReviewRequestBeenPublished: () => Effect.succeed(false) }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.PublishedPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            hasReviewRequestBeenPublished: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be loaded",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.PublishedPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            hasReviewRequestBeenPublished: () => new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.PublishedPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewPublished.href({ reviewRequestId }),
      })
    }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.mock(ReviewRequests.ReviewRequests, {})])),
  )
})
