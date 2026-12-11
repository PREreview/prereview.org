import { Effect, Layer } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as Preprints from '../../../src/Domain/Preprints/index.ts'
import { ReviewRequests, ReviewRequestWasAlreadyStarted } from '../../../src/Domain/ReviewRequests/index.ts'
import * as Commands from '../../../src/EventSourcing/Commands.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { RouteForCommand } from '../../../src/WebApp/RequestAReviewFlow/RouteForCommand.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/StartNow/index.ts'
import * as Routes from '../../../src/routes.ts'
import { Uuid } from '../../../src/types/index.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('requestReviewStart', () => {
  describe('when the user is logged in', () => {
    describe("when a request hasn't been started", () => {
      it.effect.prop(
        'when a request can be started',
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.preprintTitle({ id: fc.preprintId() }),
          fc.supportedLocale(),
          fc.uuid(),
          fc.reviewRequestNextExpectedCommand(),
        ],
        ([preprintId, user, preprintTitle, locale, uuid, nextExpectedCommand]) =>
          Effect.gen(function* () {
            const findReviewRequestByAPrereviewer = vi.fn<
              (typeof ReviewRequests.Service)['findReviewRequestByAPrereviewer']
            >(() => Effect.succeedNone)
            const getNextExpectedCommandForAUserOnAReviewRequest = vi.fn<
              (typeof ReviewRequests.Service)['getNextExpectedCommandForAUserOnAReviewRequest']
            >(() => Effect.succeed(nextExpectedCommand))
            const startReviewRequest = vi.fn<(typeof ReviewRequests.Service)['startReviewRequest']>(() => Effect.void)

            const actual = yield* Effect.provide(_.StartNow({ preprintId }), [
              Layer.mock(ReviewRequests, {
                findReviewRequestByAPrereviewer,
                startReviewRequest,
                getNextExpectedCommandForAUserOnAReviewRequest,
              }),
            ])

            expect(actual).toStrictEqual({
              _tag: 'RedirectResponse',
              status: StatusCodes.SeeOther,
              location: RouteForCommand(nextExpectedCommand).href({ reviewRequestId: uuid }),
            })
            expect(findReviewRequestByAPrereviewer).toHaveBeenCalledWith({
              requesterId: user.orcid,
              subject: preprintTitle.id,
            })
            expect(startReviewRequest).toHaveBeenCalledWith({
              startedAt: expect.anything(),
              subject: preprintTitle.id,
              reviewRequestId: uuid,
              requesterId: user.orcid,
            })
            expect(getNextExpectedCommandForAUserOnAReviewRequest).toHaveBeenCalledWith({ reviewRequestId: uuid })
          }).pipe(
            Effect.provide([
              Layer.succeed(Locale, locale),
              Layer.succeed(LoggedInUser, user),
              Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )

      it.effect.prop(
        "when a request can't be started",
        [
          fc.indeterminatePreprintId(),
          fc.user(),
          fc.preprintTitle({ id: fc.preprintId() }),
          fc.supportedLocale(),
          fc.uuid(),
          fc
            .anything()
            .chain(cause =>
              fc.constantFrom(
                new Commands.UnableToHandleCommand({ cause }),
                new ReviewRequestWasAlreadyStarted({ cause }),
              ),
            ),
        ],
        ([preprintId, user, preprintTitle, locale, uuid, error]) =>
          Effect.gen(function* () {
            const actual = yield* _.StartNow({ preprintId })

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
              Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
              Layer.mock(ReviewRequests, {
                findReviewRequestByAPrereviewer: () => Effect.succeedNone,
                startReviewRequest: () => error,
              }),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when a request has already been completed',
      [
        fc.indeterminatePreprintId(),
        fc.user(),
        fc.record({ _tag: fc.constant('PublishedReviewRequest'), id: fc.uuid() }),
        fc.preprintTitle({ id: fc.preprintId() }),
        fc.supportedLocale(),
      ],
      ([preprintId, user, reviewRequest, preprintTitle, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ preprintId })

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: Routes.RequestAReviewPublished.href({ reviewRequestId: reviewRequest.id }),
          })
        }).pipe(
          Effect.provide([
            Layer.succeed(Locale, locale),
            Layer.succeed(LoggedInUser, user),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests, {
              findReviewRequestByAPrereviewer: () => Effect.succeedSome(reviewRequest),
            }),
            Layer.mock(Uuid.GenerateUuid, {}),
          ]),
        ),
    )

    it.effect.prop(
      'when a request has already been started',
      [
        fc.indeterminatePreprintId(),
        fc.user(),
        fc.record({ _tag: fc.constantFrom('ReviewRequestPendingPublication'), id: fc.uuid() }),
        fc.preprintTitle({ id: fc.preprintId() }),
        fc.supportedLocale(),
        fc.reviewRequestNextExpectedCommand(),
      ],
      ([preprintId, user, reviewRequest, preprintTitle, locale, nextExpectedCommand]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ preprintId })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: Routes.RequestAReviewStartNow.href({ preprintId: preprintTitle.id }),
            status: StatusCodes.OK,
            title: expect.anything(),
            nav: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provide([
            Layer.succeed(Locale, locale),
            Layer.succeed(LoggedInUser, user),
            Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            Layer.mock(ReviewRequests, {
              findReviewRequestByAPrereviewer: () => Effect.succeedSome(reviewRequest),
              getNextExpectedCommandForAUserOnAReviewRequest: () => Effect.succeed(nextExpectedCommand),
            }),
            Layer.mock(Uuid.GenerateUuid, {}),
          ]),
        ),
    )
  })

  it.effect.prop(
    'when the preprint has been withdrawn',
    [fc.indeterminatePreprintId(), fc.user(), fc.withdrawnPreprintTitle(), fc.supportedLocale()],
    ([preprintId, user, preprint, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNow({ preprintId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.RequestAReviewOfThisPreprint.href({ preprintId: preprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
          Layer.mock(Preprints.Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }),
          Layer.mock(ReviewRequests, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when the user is not logged in',
    [fc.indeterminatePreprintId(), fc.supportedLocale()],
    ([preprintId, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.StartNow({ preprintId })

        expect(actual).toStrictEqual({
          _tag: 'LogInResponse',
          location: Routes.RequestAReviewStartNow.href({ preprintId }),
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
        ]),
      ),
  )
})
