import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as Commands from '../../../../src/EventSourcing/Commands.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { RouteForCommand } from '../../../../src/WebApp/RequestAReviewFlow/RouteForCommand.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/StartNowForADataset/index.ts'
import * as Routes from '../../../../src/routes.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('StartNow', () => {
  describe('when the user is logged in', () => {
    describe("when a request hasn't been started", () => {
      it.effect.prop(
        'when a request can be started',
        [
          fc.datasetId(),
          fc.user(),
          fc.datasetTitle(),
          fc.supportedLocale(),
          fc.uuid(),
          fc.reviewRequestNextExpectedCommand(),
        ],
        ([datasetId, user, datasetTitle, locale, uuid, nextExpectedCommand]) =>
          Effect.gen(function* () {
            const findReviewRequestByAPrereviewer = vi.fn<
              (typeof ReviewRequests.ReviewRequests.Service)['findReviewRequestByAPrereviewer']
            >(() => Effect.succeedNone)
            const getNextExpectedCommandForAUserOnAReviewRequest = vi.fn<
              (typeof ReviewRequests.ReviewRequestQueries.Service)['getNextExpectedCommandForAUserOnAReviewRequest']
            >(() => Effect.succeed(nextExpectedCommand))
            const startReviewRequest = vi.fn<
              (typeof ReviewRequests.ReviewRequestCommands.Service)['startReviewRequest']
            >(() => Effect.void)

            const actual = yield* Effect.provide(_.StartNowForADataset({ datasetId }), [
              Layer.mock(ReviewRequests.ReviewRequests, { findReviewRequestByAPrereviewer }),
              Layer.mock(ReviewRequests.ReviewRequestQueries, { getNextExpectedCommandForAUserOnAReviewRequest }),
              Layer.mock(ReviewRequests.ReviewRequestCommands, { startReviewRequest }),
            ])

            expect(actual).toStrictEqual({
              _tag: 'RedirectResponse',
              status: StatusCodes.SeeOther,
              location: RouteForCommand(nextExpectedCommand).href({ reviewRequestId: uuid }),
            })
            expect(findReviewRequestByAPrereviewer).toHaveBeenCalledWith({
              requesterId: user.orcid,
              subject: datasetTitle.id,
            })
            expect(startReviewRequest).toHaveBeenCalledWith({
              startedAt: expect.anything(),
              subject: datasetTitle.id,
              reviewRequestId: uuid,
              requesterId: user.orcid,
            })
            expect(getNextExpectedCommandForAUserOnAReviewRequest).toHaveBeenCalledWith({ reviewRequestId: uuid })
          }).pipe(
            Effect.provide([
              Layer.succeed(Locale, locale),
              Layer.succeed(LoggedInUser, user),
              Layer.mock(Datasets.Datasets, { getDatasetTitle: () => Effect.succeed(datasetTitle) }),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )

      it.effect.prop(
        "when a request can't be started",
        [
          fc.datasetId(),
          fc.user(),
          fc.datasetTitle(),
          fc.supportedLocale(),
          fc.uuid(),
          fc
            .anything()
            .chain(cause =>
              fc.constantFrom(
                new Commands.UnableToHandleCommand({ cause }),
                new ReviewRequests.ReviewRequestWasAlreadyStarted({ cause }),
              ),
            ),
        ],
        ([datasetId, user, datasetTitle, locale, uuid, error]) =>
          Effect.gen(function* () {
            const actual = yield* _.StartNowForADataset({ datasetId })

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
              Layer.mock(Datasets.Datasets, { getDatasetTitle: () => Effect.succeed(datasetTitle) }),
              Layer.mock(ReviewRequests.ReviewRequestCommands, { startReviewRequest: () => error }),
              Layer.mock(ReviewRequests.ReviewRequests, { findReviewRequestByAPrereviewer: () => Effect.succeedNone }),
              Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(uuid) }),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when a request has already been completed',
      [
        fc.datasetId(),
        fc.user(),
        fc.record({ _tag: fc.constant('PublishedReviewRequest'), id: fc.uuid() }),
        fc.datasetTitle(),
        fc.supportedLocale(),
      ],
      ([datasetId, user, reviewRequest, datasetTitle, locale]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNowForADataset({ datasetId })

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: Routes.RequestAReviewPublished.href({ reviewRequestId: reviewRequest.id }),
          })
        }).pipe(
          Effect.provide([
            Layer.succeed(Locale, locale),
            Layer.succeed(LoggedInUser, user),
            Layer.mock(Datasets.Datasets, { getDatasetTitle: () => Effect.succeed(datasetTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequests, {
              findReviewRequestByAPrereviewer: () => Effect.succeedSome(reviewRequest),
            }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
            Layer.mock(Uuid.GenerateUuid, {}),
          ]),
        ),
    )

    it.effect.prop(
      'when a request has already been started',
      [
        fc.datasetId(),
        fc.user(),
        fc.record({ _tag: fc.constantFrom('ReviewRequestPendingPublication'), id: fc.uuid() }),
        fc.datasetTitle(),
        fc.supportedLocale(),
        fc.reviewRequestNextExpectedCommand(),
      ],
      ([datasetId, user, reviewRequest, datasetTitle, locale, nextExpectedCommand]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNowForADataset({ datasetId })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: Routes.RequestAReviewStartNowForADataset.href({ datasetId: datasetTitle.id }),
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
            Layer.mock(Datasets.Datasets, { getDatasetTitle: () => Effect.succeed(datasetTitle) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
            Layer.mock(ReviewRequests.ReviewRequests, {
              findReviewRequestByAPrereviewer: () => Effect.succeedSome(reviewRequest),
            }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getNextExpectedCommandForAUserOnAReviewRequest: () => Effect.succeed(nextExpectedCommand),
            }),
            Layer.mock(Uuid.GenerateUuid, {}),
          ]),
        ),
    )
  })

  it.effect.prop('when the user is not logged in', [fc.datasetId(), fc.supportedLocale()], ([datasetId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.StartNowForADataset({ datasetId })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.RequestAReviewStartNowForADataset.href({ datasetId }),
      })
    }).pipe(
      Effect.provide([
        Layer.succeed(Locale, locale),
        Layer.mock(Datasets.Datasets, {}),
        Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
        Layer.mock(ReviewRequests.ReviewRequests, {}),
        Layer.mock(ReviewRequests.ReviewRequestQueries, {}),
        Layer.mock(Uuid.GenerateUuid, {}),
      ]),
    ),
  )
})
