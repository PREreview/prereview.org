import { Effect, Layer } from 'effect'
import { UrlParams } from 'effect/http'
import { Locale } from '../../../src/Context.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import * as Commands from '../../../src/EventSourcing/Commands.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/ChooseYourPersonaPage/index.ts'
import { RouteForCommand } from '../../../src/WebApp/RequestAReviewFlow/RouteForCommand.ts'
import * as Routes from '../../../src/routes.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

const preprintPersonaChoice = () =>
  fc.record({ subject: fc.preprintId(), persona: fc.maybe(fc.constantFrom('public', 'pseudonym')) })

const personaChoice = () =>
  fc.oneof(
    preprintPersonaChoice(),
    fc.record({ subject: fc.datasetId(), persona: fc.maybe(fc.constantFrom('public', 'pseudonym')) }),
  )

describe('ChooseYourPersonaPage', () => {
  it.effect.prop(
    'when the request is unpublished',
    [fc.uuid(), fc.user(), personaChoice(), fc.publicPersona(), fc.pseudonymPersona(), fc.supportedLocale()],
    ([reviewRequestId, user, reviewRequest, publicPersona, pseudonymPersona, locale]) =>
      Effect.gen(function* () {
        const getPersonaChoice = vi.fn<(typeof ReviewRequests.ReviewRequests.Service)['getPersonaChoice']>(() =>
          Effect.succeed(reviewRequest),
        )

        const actual = yield* Effect.provide(
          _.ChooseYourPersonaPage({ reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequests, { getPersonaChoice }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: [],
        })
        expect(getPersonaChoice).toHaveBeenCalledWith({ reviewRequestId, requesterId: user.orcid })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request for a preprint is published',
    [fc.uuid(), fc.user(), fc.preprintId(), fc.supportedLocale()],
    ([reviewRequestId, user, subject, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ preprintId: subject }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getPersonaChoice: () => new ReviewRequests.ReviewRequestHasBeenPublished({ subject }),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request for a dataset is published',
    [fc.uuid(), fc.user(), fc.datasetId(), fc.supportedLocale()],
    ([reviewRequestId, user, subject, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ reviewRequestId })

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
            getPersonaChoice: () => new ReviewRequests.ReviewRequestHasBeenPublished({ subject }),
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
        const actual = yield* _.ChooseYourPersonaPage({ reviewRequestId })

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
            getPersonaChoice: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request cannot be loaded',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ reviewRequestId })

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
            getPersonaChoice: () => new ReviewRequests.ReviewRequestsAreUnavailable({}),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.ChooseYourPersonaPage({ reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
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

describe('ChooseYourPersonaSubmission', () => {
  it.effect.prop(
    'when the persona is set for a preprint',
    [
      fc.uuid(),
      fc.user(),
      preprintPersonaChoice(),
      fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') }),
      fc.supportedLocale(),
      fc.reviewRequestNextExpectedCommand(),
    ],
    ([reviewRequestId, user, reviewRequest, body, locale, nextExpectedCommand]) =>
      Effect.gen(function* () {
        const choosePersona = vi.fn<(typeof ReviewRequests.ReviewRequestCommands.Service)['choosePersona']>(
          () => Effect.void,
        )

        const actual = yield* Effect.provide(
          _.ChooseYourPersonaSubmission({ body: UrlParams.fromInput(body), reviewRequestId }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, { choosePersona }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: RouteForCommand(nextExpectedCommand).href({
            preprintId: reviewRequest.subject,
            reviewRequestId,
          }),
        })
        expect(choosePersona).toHaveBeenCalledWith({ persona: body.chooseYourPersona, reviewRequestId })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getPersonaChoice: () => Effect.succeed(reviewRequest),
          }),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getNextExpectedCommandForAUserOnAReviewRequest: () => Effect.succeed(nextExpectedCommand),
          }),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the persona can't be set",
    [
      fc.uuid(),
      fc.user(),
      personaChoice(),
      fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') }),
      fc.supportedLocale(),
    ],
    ([reviewRequestId, user, reviewRequest, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.fromInput(body), reviewRequestId })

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
            getPersonaChoice: () => Effect.succeed(reviewRequest),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {
            choosePersona: () => new Commands.UnableToHandleCommand({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request for a preprint has already been published',
    [
      fc.uuid(),
      fc.user(),
      fc.preprintId(),
      fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') }),
      fc.supportedLocale(),
    ],
    ([reviewRequestId, user, subject, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.fromInput(body), reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ preprintId: subject }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getPersonaChoice: () => new ReviewRequests.ReviewRequestHasBeenPublished({ subject }),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the request for a preprint is published while choosing a name',
    [
      fc.uuid(),
      fc.user(),
      preprintPersonaChoice(),
      fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') }),
      fc.supportedLocale(),
    ],
    ([reviewRequestId, user, reviewRequest, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.fromInput(body), reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewPublished.href({ preprintId: reviewRequest.subject }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getPersonaChoice: () => Effect.succeed(reviewRequest),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {
            choosePersona: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the form is invalid',
    [fc.uuid(), fc.user(), personaChoice(), fc.publicPersona(), fc.pseudonymPersona(), fc.supportedLocale()],
    ([reviewRequestId, user, reviewRequest, publicPersona, pseudonymPersona, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.empty, reviewRequestId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
          status: StatusCodes.BadRequest,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['error-summary.js'],
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(ReviewRequests.ReviewRequests, {
            getPersonaChoice: () => Effect.succeed(reviewRequest),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the request is unknown',
    [fc.uuid(), fc.user(), fc.supportedLocale()],
    ([reviewRequestId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.empty, reviewRequestId })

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
            getPersonaChoice: () => new ReviewRequests.UnknownReviewRequest({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop('when the user is not logged in', [fc.uuid(), fc.supportedLocale()], ([reviewRequestId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.ChooseYourPersonaSubmission({ body: UrlParams.empty, reviewRequestId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        Layer.mock(Prereviewers.Prereviewers, {}),
      ]),
    ),
  )
})
