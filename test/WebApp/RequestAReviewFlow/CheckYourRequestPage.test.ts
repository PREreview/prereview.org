import { Effect, Layer, Option } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import * as Commands from '../../../src/EventSourcing/Commands.ts'
import * as Routes from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { Temporal } from '../../../src/types/index.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/CheckYourRequestPage/index.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

const persona = () => fc.constantFrom('public', 'pseudonym')

const readyReviewRequest = () => fc.record({ subject: fc.oneof(fc.preprintId(), fc.datasetId()), persona: persona() })

describe('CheckYourRequestPage', () => {
  it.effect.prop(
    'when the request is ready to be published',
    [fc.uuid(), fc.user(), readyReviewRequest(), fc.publicPersona(), fc.pseudonymPersona(), fc.supportedLocale()],
    ([reviewRequestId, user, reviewRequest, publicPersona, pseudonymPersona, locale]) =>
      Effect.gen(function* () {
        const getReviewRequestReadyToBePublished = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['getReviewRequestReadyToBePublished']
        >(() => Effect.succeed(reviewRequest))

        const actual = yield* Effect.provide(_.CheckYourRequestPage({ reviewRequestId }), [
          Layer.mock(ReviewRequests.ReviewRequests, { getReviewRequestReadyToBePublished }),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
        ])

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['single-use-form.js'],
        })
        expect(getReviewRequestReadyToBePublished).toHaveBeenCalledWith({ reviewRequestId, requesterId: user.orcid })
      }).pipe(Effect.provide([Layer.succeed(Locale, locale), Layer.succeed(LoggedInUser, user)])),
  )

  it.effect.prop(
    'when the request is already published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when a name hasn't been chosen",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getReviewRequestReadyToBePublished: () =>
              new ReviewRequests.ReviewRequestNotReadyToBePublished({
                missing: ['PersonaForAReviewRequestWasChosen', 'ContactAddressVerified'],
              }),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when an email address hasn't been verified",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () =>
              new ReviewRequests.ReviewRequestNotReadyToBePublished({
                missing: ['ContactAddressVerified', 'DecisionOnReviewNotifications'],
              }),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when a preprint request doesn't have a decision on notifications",
    [fc.uuid(), fc.user(), fc.preprintId(), fc.supportedLocale()],
    ([reviewRequestId, user, preprintId, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewReceiveNotifications.href({ preprintId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getReviewRequestReadyToBePublished: () =>
              new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['DecisionOnReviewNotifications'] }),
            getPersonaChoice: () => Effect.succeed({ subject: preprintId, persona: Option.some('public') }),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be loaded",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.CheckYourRequestPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(Prereviewers.Prereviewers, {}),
      ]),
    ),
  )
})

describe('CheckYourRequestSubmission', () => {
  it.effect.prop(
    'when the request can be published',
    [fc.uuid(), fc.user(), readyReviewRequest(), fc.supportedLocale()],
    ([reviewRequestId, user, reviewRequest, locale]) =>
      Effect.gen(function* () {
        const publishReviewRequest = vi.fn<
          (typeof ReviewRequests.ReviewRequestCommands.Service)['publishReviewRequest']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.CheckYourRequestSubmission({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, { publishReviewRequest }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ reviewRequestId }),
        })
        expect(publishReviewRequest).toHaveBeenCalledWith({
          publishedAt: yield* Temporal.currentInstant,
          reviewRequestId,
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getReviewRequestReadyToBePublished: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be published",
    [
      fc.uuid(),
      fc.user(),
      readyReviewRequest(),
      fc.supportedLocale(),
      fc.anything().map(cause => new Commands.UnableToHandleCommand({ cause })),
    ],
    ([reviewRequestId, user, reviewRequest, locale, error]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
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
            getReviewRequestReadyToBePublished: () => Effect.succeed(reviewRequest),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, { publishReviewRequest: () => error }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is already published',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when a name hasn't been chosen",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getReviewRequestReadyToBePublished: () =>
              new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['PersonaForAReviewRequestWasChosen'] }),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the request can't be loaded",
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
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
            getReviewRequestReadyToBePublished: () => new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.CheckYourRequestSubmission({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
      ]),
    ),
  )
})
