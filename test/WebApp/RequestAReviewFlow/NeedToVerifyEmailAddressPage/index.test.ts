import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import {
  NoContactAddress,
  UnverifiedContactAddress,
  VerifiedContactAddress,
} from '../../../../src/Domain/ReviewRequests/GetContactAddressForAReviewRequest/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/NeedToVerifyEmailAddressPage/index.ts'
import * as Routes from '../../../../src/routes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('NeedToVerifyEmailAddressPage', () => {
  it.effect.prop(
    "when the contact address hasn't been verified",
    [fc.uuid(), fc.user(), fc.emailAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, emailAddress, locale]) =>
      Effect.gen(function* () {
        const getContactAddressForAReviewRequest = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['getContactAddressForAReviewRequest']
        >(() => Effect.succeed(new UnverifiedContactAddress({ value: emailAddress })))

        const actual = yield* Effect.provide(
          _.NeedToVerifyEmailAddressPage({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequests, { getContactAddressForAReviewRequest }),
        )

        expect(actual).toMatchObject({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewNeedToVerifyEmailAddress.href({ reviewRequestId }),
          status: StatusCodes.OK,
        })
        expect(getContactAddressForAReviewRequest).toHaveBeenCalledWith({ reviewRequestId, requesterId: user.orcid })
      }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.succeed(LoggedInUser, user)])),
  )

  it.effect.prop(
    'when the contact address has been verified',
    [fc.uuid(), fc.user(), fc.emailAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, emailAddress, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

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
            getContactAddressForAReviewRequest: () =>
              Effect.succeed(new VerifiedContactAddress({ value: emailAddress })),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when there is no contact address',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getContactAddressForAReviewRequest: () => Effect.succeed(new NoContactAddress()),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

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
            getContactAddressForAReviewRequest: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.NotFound })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getContactAddressForAReviewRequest: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be loaded",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.ServiceUnavailable })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getContactAddressForAReviewRequest: () => new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewNeedToVerifyEmailAddress.href({ reviewRequestId }),
      })
    }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.mock(ReviewRequests.ReviewRequests, {})])),
  )
})
