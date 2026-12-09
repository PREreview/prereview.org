import { Effect, Layer, Option } from 'effect'
import { UrlParams } from 'effect/http'
import { Locale } from '../../../src/Context.ts'
import * as Preprints from '../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import * as Commands from '../../../src/EventSourcing/Commands.ts'
import * as Queries from '../../../src/EventSourcing/Queries.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/ChooseYourPersonaPage/index.ts'
import { RouteForCommand } from '../../../src/WebApp/RequestAReviewFlow/RouteForCommand.ts'
import * as Routes from '../../../src/routes.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('ChooseYourPersonaPage', () => {
  describe('when the user is logged in', () => {
    describe('when there is a incomplete request', () => {
      it.effect.prop(
        'when the form needs submitting',
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.publicPersona(),
          fc.pseudonymPersona(),
          fc.record({
            reviewRequestId: fc.uuid(),
            personaChoice: fc.maybe(fc.constantFrom('public', 'pseudonym')),
          }),
          fc.preprintTitle({ id: fc.preprintId() }),
          fc.supportedLocale(),
        ],
        ([preprintId, user, publicPersona, pseudonymPersona, reviewRequest, preprintTitle, locale]) =>
          Effect.gen(function* () {
            const getPersonaChoice = vi.fn<(typeof ReviewRequests.ReviewRequestQueries.Service)['getPersonaChoice']>(
              () => Effect.succeed(reviewRequest),
            )
            const getPreprintTitle = vi.fn<(typeof Preprints.Preprints.Service)['getPreprintTitle']>(() =>
              Effect.succeed(preprintTitle),
            )

            const actual = yield* Effect.provide(_.ChooseYourPersonaPage({ preprintId }), [
              Layer.mock(Preprints.Preprints, { getPreprintTitle }),
              Layer.mock(ReviewRequests.ReviewRequestQueries, { getPersonaChoice }),
            ])

            expect(actual).toStrictEqual({
              _tag: 'StreamlinePageResponse',
              canonical: Routes.RequestAReviewChooseYourPersona.href({ preprintId: preprintTitle.id }),
              status: StatusCodes.OK,
              title: expect.anything(),
              nav: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'form',
              js: [],
            })
            expect(getPersonaChoice).toHaveBeenCalledWith({ requesterId: user.orcid, preprintId: preprintTitle.id })
            expect(getPreprintTitle).toHaveBeenCalledWith(preprintId)
          }).pipe(
            Effect.provide([
              Layer.succeed(Locale, locale),
              Layer.succeed(LoggedInUser, user),
              Layer.mock(Prereviewers.Prereviewers, {
                getPublicPersona: () => Effect.succeed(publicPersona),
                getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
              }),
              Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when the request is already complete',
      [fc.indeterminatePreprintId(), fc.user(), fc.preprintTitle({ id: fc.preprintId() }), fc.supportedLocale()],
      ([preprintId, user, preprintTitle, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.ChooseYourPersonaPage({ preprintId })

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: Routes.RequestAReviewPublished.href({ preprintId }),
          })
        }).pipe(
          Effect.provide([
            Layer.succeed(Locale, locale),
            Layer.succeed(LoggedInUser, user),
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getPersonaChoice: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when a request hasn't been started",
      [fc.indeterminatePreprintId(), fc.user(), fc.preprintTitle({ id: fc.preprintId() }), fc.supportedLocale()],
      ([preprintId, user, preprintTitle, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.ChooseYourPersonaPage({ preprintId })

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
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getPersonaChoice: () => new ReviewRequests.UnknownReviewRequest({}),
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    'when the request cannot be loaded',
    [fc.indeterminatePreprintId(), fc.user(), fc.preprintTitle({ id: fc.preprintId() }), fc.supportedLocale()],
    ([preprintId, user, preprintTitle, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ preprintId })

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
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, { getPersonaChoice: () => new Queries.UnableToQuery({}) }),
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.user(), fc.supportedLocale()],
    ([preprintId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ preprintId })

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
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, {
            getPreprintTitle: () => new Preprints.PreprintIsUnavailable({}),
          }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the user is not logged in',
    [fc.indeterminatePreprintId(), fc.supportedLocale()],
    ([preprintId, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaPage({ preprintId })

        expect(actual).toStrictEqual({
          _tag: 'LogInResponse',
          location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        ]),
      ),
  )
})

describe('ChooseYourPersonaSubmission', () => {
  describe('when the user is logged in', () => {
    describe('when there is a incomplete request', () => {
      it.effect.prop(
        'when the persona is set',
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.record({
            reviewRequestId: fc.uuid(),
            personaChoice: fc.maybe(fc.constantFrom('public', 'pseudonym')),
          }),
          fc.preprintTitle({ id: fc.preprintId() }),
          fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') }),
          fc.supportedLocale(),
          fc.reviewRequestNextExpectedCommand(),
        ],
        ([preprintId, user, reviewRequest, preprintTitle, body, locale, nextExpectedCommand]) =>
          Effect.gen(function* () {
            const getPersonaChoice = vi.fn<(typeof ReviewRequests.ReviewRequestQueries.Service)['getPersonaChoice']>(
              () => Effect.succeed(reviewRequest),
            )
            const getNextExpectedCommandForAUserOnAReviewRequest = vi.fn<
              (typeof ReviewRequests.ReviewRequestQueries.Service)['getNextExpectedCommandForAUserOnAReviewRequest']
            >(() => Effect.succeed(nextExpectedCommand))
            const getPreprintTitle = vi.fn<(typeof Preprints.Preprints.Service)['getPreprintTitle']>(() =>
              Effect.succeed(preprintTitle),
            )
            const choosePersona = vi.fn<(typeof ReviewRequests.ReviewRequestCommands.Service)['choosePersona']>(
              () => Effect.void,
            )

            const actual = yield* Effect.provide(
              _.ChooseYourPersonaSubmission({ body: UrlParams.fromInput(body), preprintId }),
              [
                Layer.mock(Preprints.Preprints, { getPreprintTitle }),
                Layer.mock(ReviewRequests.ReviewRequestQueries, {
                  getPersonaChoice,
                  getNextExpectedCommandForAUserOnAReviewRequest,
                }),
                Layer.mock(ReviewRequests.ReviewRequestCommands, { choosePersona }),
              ],
            )

            expect(actual).toStrictEqual({
              _tag: 'RedirectResponse',
              status: StatusCodes.SeeOther,
              location: RouteForCommand(nextExpectedCommand).href({
                preprintId: preprintTitle.id,
                reviewRequestId: reviewRequest.reviewRequestId,
              }),
            })
            expect(getPersonaChoice).toHaveBeenCalledWith({ requesterId: user.orcid, preprintId: preprintTitle.id })
            expect(getPreprintTitle).toHaveBeenCalledWith(preprintId)
            expect(choosePersona).toHaveBeenCalledWith({
              persona: body.chooseYourPersona,
              reviewRequestId: reviewRequest.reviewRequestId,
            })
            expect(getNextExpectedCommandForAUserOnAReviewRequest).toHaveBeenCalledWith({
              reviewRequestId: reviewRequest.reviewRequestId,
            })
          }).pipe(
            Effect.provide([
              Layer.succeed(Locale, locale),
              Layer.succeed(LoggedInUser, user),
              Layer.mock(Prereviewers.Prereviewers, {}),
            ]),
          ),
      )

      it.effect.prop(
        "when the persona can't be set",
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.record({
            reviewRequestId: fc.uuid(),
            personaChoice: fc.maybe(fc.constantFrom('public', 'pseudonym')),
          }),
          fc.preprintTitle(),
          fc.urlParams(fc.record({ chooseYourPersona: fc.constantFrom('public', 'pseudonym') })),
          fc.supportedLocale(),
          fc.anything().map(cause => new Commands.UnableToHandleCommand({ cause })),
        ],
        ([preprintId, user, reviewRequest, preprintTitle, body, locale, error]) =>
          Effect.gen(function* () {
            const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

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
              Layer.mock(Prereviewers.Prereviewers, {}),
              Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
              Layer.mock(ReviewRequests.ReviewRequestCommands, { choosePersona: () => error }),
              Layer.mock(ReviewRequests.ReviewRequestQueries, {
                getPersonaChoice: () => Effect.succeed(reviewRequest),
              }),
            ]),
          ),
      )

      it.effect.prop(
        'when the form is invalid',
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.publicPersona(),
          fc.pseudonymPersona(),
          fc.record({
            reviewRequestId: fc.uuid(),
            personaChoice: fc.maybe(fc.constantFrom('public', 'pseudonym')),
          }),
          fc.preprintTitle({ id: fc.preprintId() }),
          fc.oneof(
            fc.urlParams().filter(urlParams => Option.isNone(UrlParams.getFirst(urlParams, 'chooseYourPersona'))),
            fc.urlParams(
              fc.record({
                chooseYourPersona: fc.string().filter(string => !['public', 'pseudonym'].includes(string)),
              }),
            ),
          ),
          fc.supportedLocale(),
        ],
        ([preprintId, user, publicPersona, pseudonymPersona, reviewRequest, preprintTitle, body, locale]) =>
          Effect.gen(function* () {
            const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

            expect(actual).toStrictEqual({
              _tag: 'StreamlinePageResponse',
              canonical: Routes.RequestAReviewChooseYourPersona.href({ preprintId: preprintTitle.id }),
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
              Layer.mock(Prereviewers.Prereviewers, {
                getPublicPersona: () => Effect.succeed(publicPersona),
                getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
              }),
              Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
              Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
              Layer.mock(ReviewRequests.ReviewRequestQueries, {
                getPersonaChoice: () => Effect.succeed(reviewRequest),
              }),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when the request is already complete',
      [
        fc.indeterminatePreprintId(),
        fc.user(),
        fc.preprintTitle({ id: fc.preprintId() }),
        fc.urlParams(),
        fc.supportedLocale(),
      ],
      ([preprintId, user, preprintTitle, body, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: Routes.RequestAReviewPublished.href({ preprintId }),
          })
        }).pipe(
          Effect.provide([
            Layer.succeed(Locale, locale),
            Layer.succeed(LoggedInUser, user),
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getPersonaChoice: () => new ReviewRequests.ReviewRequestHasBeenPublished({}),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when a request hasn't been started",
      [
        fc.indeterminatePreprintId(),
        fc.user(),
        fc.preprintTitle({ id: fc.preprintId() }),
        fc.urlParams(),
        fc.supportedLocale(),
      ],
      ([preprintId, user, preprintTitle, body, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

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
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getPersonaChoice: () => new ReviewRequests.UnknownReviewRequest({}),
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    'when the request cannot be loaded',
    [
      fc.indeterminatePreprintId(),
      fc.user(),
      fc.preprintTitle({ id: fc.preprintId() }),
      fc.urlParams(),
      fc.supportedLocale(),
    ],
    ([preprintId, user, preprintTitle, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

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
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, { getPersonaChoice: () => new Queries.UnableToQuery({}) }),
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.user(), fc.urlParams(), fc.supportedLocale()],
    ([preprintId, user, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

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
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, { getPreprintTitle: () => new Preprints.PreprintIsUnavailable({}) }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the user is not logged in',
    [fc.indeterminatePreprintId(), fc.urlParams(), fc.supportedLocale()],
    ([preprintId, body, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.ChooseYourPersonaSubmission({ body, preprintId })

        expect(actual).toStrictEqual({
          _tag: 'LogInResponse',
          location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        ]),
      ),
  )
})
