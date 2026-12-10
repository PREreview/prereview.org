import { Effect, Layer } from 'effect'
import { UrlParams } from 'effect/http'
import { Locale } from '../../../../src/Context.ts'
import { Prereviewers } from '../../../../src/Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/ReceiveNotificationsPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('ReceiveNotificationsPage', () => {
  it.effect.prop(
    'when a decision is needed',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const doesAReviewRequestNeedADecisionOnReviewNotifications = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['doesAReviewRequestNeedADecisionOnReviewNotifications']
        >(() => Effect.succeed({ subjectType: 'preprint', needsADecision: true }))

        const actual = yield* Effect.provide(
          _.ReceiveNotificationsPage({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequests, { doesAReviewRequestNeedADecisionOnReviewNotifications }),
        )

        expect(actual).toMatchObject({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }),
          status: StatusCodes.OK,
        })
        expect(doesAReviewRequestNeedADecisionOnReviewNotifications).toHaveBeenCalledWith({
          reviewRequestId,
          requesterId: user.orcid,
        })
      }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.succeed(LoggedInUser, user)])),
  )

  it.effect.prop(
    "when a decision isn't needed",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              Effect.succeed({ subjectType: 'preprint', needsADecision: false }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsPage({ reviewRequestId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.NotFound })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be loaded",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsPage({ reviewRequestId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.ServiceUnavailable })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.ReceiveNotificationsPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }),
      })
    }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.mock(ReviewRequests.ReviewRequests, {})])),
  )
})

describe('ReceiveNotificationsSubmission', () => {
  it.effect.prop(
    'when the requester opts in',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const optInToNotificationsForReviewsPublishedInResponseToRequests = vi.fn<
          (typeof Prereviewers.Service)['optInToNotificationsForReviewsPublishedInResponseToRequests']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.ReceiveNotificationsSubmission({
            body: UrlParams.fromInput({ receiveNotifications: 'yes' }),
            reviewRequestId,
          }),
          Layer.mock(Prereviewers, { optInToNotificationsForReviewsPublishedInResponseToRequests }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
        })
        expect(optInToNotificationsForReviewsPublishedInResponseToRequests).toHaveBeenCalledWith(user.orcid)
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              Effect.succeed({ subjectType: 'preprint', needsADecision: true }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the requester opts out',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const optOutOfNotificationsForReviewsPublishedInResponseToRequests = vi.fn<
          (typeof Prereviewers.Service)['optOutOfNotificationsForReviewsPublishedInResponseToRequests']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.ReceiveNotificationsSubmission({
            body: UrlParams.fromInput({ receiveNotifications: 'no' }),
            reviewRequestId,
          }),
          Layer.mock(Prereviewers, { optOutOfNotificationsForReviewsPublishedInResponseToRequests }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
        })
        expect(optOutOfNotificationsForReviewsPublishedInResponseToRequests).toHaveBeenCalledWith(user.orcid)
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              Effect.succeed({ subjectType: 'preprint', needsADecision: true }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the form is invalid',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsSubmission({ body: UrlParams.empty, reviewRequestId })

        expect(actual).toMatchObject({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }),
          status: StatusCodes.BadRequest,
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              Effect.succeed({ subjectType: 'preprint', needsADecision: true }),
          }),
          Layer.mock(Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReceiveNotificationsSubmission({ body: UrlParams.empty, reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            doesAReviewRequestNeedADecisionOnReviewNotifications: () =>
              new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
          Layer.mock(Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.ReceiveNotificationsSubmission({ body: UrlParams.empty, reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(Prereviewers, {}),
      ]),
    ),
  )
})
