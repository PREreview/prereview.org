import { Effect, Layer, Option } from 'effect'
import { UrlParams } from 'effect/http'
import { Locale } from '../../../../src/Context.ts'
import { ContactEmailAddresses } from '../../../../src/Domain/ContactEmailAddresses/index.ts'
import {
  NoContactAddress,
  UnverifiedContactAddress,
  VerifiedContactAddress,
} from '../../../../src/Domain/ReviewRequests/GetContactAddressForAReviewRequest/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/EnterEmailAddressPage/index.ts'
import * as Routes from '../../../../src/routes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const unverifiedContactAddress = () =>
  fc.oneof(
    fc.constant(new NoContactAddress()),
    fc.emailAddress().map(value => new UnverifiedContactAddress({ value })),
  )

describe('EnterEmailAddressPage', () => {
  it.effect.prop(
    "when the contact address hasn't been verified",
    [fc.uuid(), fc.user(), unverifiedContactAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, contactAddress, locale]) =>
      Effect.gen(function* () {
        const getContactAddressForAReviewRequest = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['getContactAddressForAReviewRequest']
        >(() => Effect.succeed(contactAddress))

        const actual = yield* Effect.provide(
          _.EnterEmailAddressPage({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequests, { getContactAddressForAReviewRequest }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }),
          status: StatusCodes.OK,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: [],
        })
        expect(getContactAddressForAReviewRequest).toHaveBeenCalledWith({ reviewRequestId, requesterId: user.orcid })
      }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.succeed(LoggedInUser, user)])),
  )

  it.effect.prop(
    'when the contact address has been verified',
    [fc.uuid(), fc.user(), fc.emailAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, emailAddress, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewRequestId })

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
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewRequestId })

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
        const actual = yield* _.EnterEmailAddressPage({ reviewRequestId })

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
        const actual = yield* _.EnterEmailAddressPage({ reviewRequestId })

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
      const actual = yield* _.EnterEmailAddressPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }),
      })
    }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.mock(ReviewRequests.ReviewRequests, {})])),
  )
})

describe('EnterEmailAddressSubmission', () => {
  it.effect.prop(
    'when the form is completed for a preprint request',
    [fc.uuid(), fc.user(), unverifiedContactAddress(), fc.emailAddress(), fc.preprintId(), fc.supportedLocale()],
    ([reviewRequestId, user, contactAddress, emailAddress, preprintId, locale]) =>
      Effect.gen(function* () {
        const startVerificationOfContactEmailAddress = vi.fn<
          (typeof ContactEmailAddresses.Service)['startVerificationOfContactEmailAddress']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.EnterEmailAddressSubmission({ body: UrlParams.fromInput({ emailAddress }), reviewRequestId }),
          Layer.mock(ContactEmailAddresses, { startVerificationOfContactEmailAddress }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewNeedToVerifyEmailAddress.href({ preprintId }),
        })
        expect(startVerificationOfContactEmailAddress).toHaveBeenCalledWith({
          orcidId: user.orcid,
          emailAddress,
          resumeAt: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getContactAddressForAReviewRequest: () => Effect.succeed(contactAddress),
            getPersonaChoice: () => Effect.succeed({ subject: preprintId, persona: Option.none() }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the form is invalid',
    [fc.uuid(), fc.user(), unverifiedContactAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, contactAddress, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }),
          status: StatusCodes.BadRequest,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['error-summary.js'],
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getContactAddressForAReviewRequest: () => Effect.succeed(contactAddress),
          }),
          Layer.mock(ContactEmailAddresses, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the contact address has been verified',
    [fc.uuid(), fc.user(), fc.emailAddress(), fc.supportedLocale()],
    ([reviewRequestId, user, emailAddress, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewRequestId })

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
          Layer.mock(ContactEmailAddresses, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request has been published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewRequestId })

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
          Layer.mock(ContactEmailAddresses, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(ContactEmailAddresses, {}),
      ]),
    ),
  )
})
