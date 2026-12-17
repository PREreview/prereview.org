import { Effect, Layer, Result } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as Comments from '../../../src/Domain/Comments/index.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import { UnableToHandleCommand } from '../../../src/EventSourcing/Commands.ts'
import * as Queries from '../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { Uuid } from '../../../src/types/index.ts'
import { LoggedInUser } from '../../../src/user.ts'
import { RouteForCommand } from '../../../src/WebApp/WriteCommentFlow/Routes.ts'
import * as _ from '../../../src/WebApp/WriteCommentFlow/StartNow/index.ts'
import * as fc from '../../fc.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('StartNow', () => {
  describe('when there is a user', () => {
    describe("when they haven't started a comment", () => {
      it.effect.prop(
        'when the comment can be created',
        [
          fc.oneof(fc.integer(), fc.uuid()),
          fc.supportedLocale(),
          fc.user(),
          fc.publishedPreprintReviewOfAnyPreprint(),
          fc.uuid(),
          fc.expectedCommandForUser().filter(nextCommand => nextCommand._tag !== 'ExpectedToStartAComment'),
        ],
        ([id, locale, user, prereview, commentId, nextCommand]) =>
          Effect.gen(function* () {
            const handleCommentCommand = vi.fn<typeof Comments.HandleCommentCommand.Service>(() => Effect.void)
            const getNextExpectedCommandForUserOnAComment = vi.fn<
              typeof Comments.GetNextExpectedCommandForUserOnAComment.Service
            >(() => Effect.succeed(Result.succeed(nextCommand)))

            const actual = yield* _.StartNow({ id }).pipe(
              Effect.provideService(Comments.HandleCommentCommand, handleCommentCommand),
              Effect.provideService(
                Comments.GetNextExpectedCommandForUserOnAComment,
                getNextExpectedCommandForUserOnAComment,
              ),
            )

            expect(actual).toStrictEqual({
              _tag: 'RedirectResponse',
              status: StatusCodes.SeeOther,
              location: RouteForCommand(nextCommand).href({ commentId }),
            })

            expect(handleCommentCommand).toHaveBeenCalledWith(
              new Comments.StartComment({ commentId, prereviewId: prereview.id, authorId: user.orcid }),
            )
            expect(getNextExpectedCommandForUserOnAComment).toHaveBeenCalledWith(commentId)
          }).pipe(
            Effect.provideService(Locale, locale),
            Effect.provide(Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(commentId) })),
            Effect.provideService(Comments.GetNextExpectedCommandForUser, () =>
              Effect.succeed(new Comments.ExpectedToStartAComment()),
            ),
            Effect.provide(
              Layer.mock(PreprintReviews.PreprintReviews, {
                getPublishedPreprintReview: () => Effect.succeed(prereview),
              }),
            ),
            Effect.provideService(LoggedInUser, user),
          ),
      )

      it.effect.prop(
        "when the comment can't be created",
        [
          fc.oneof(fc.integer(), fc.uuid()),
          fc.supportedLocale(),
          fc.user(),
          fc.publishedPreprintReviewOfAnyPreprint(),
          fc.uuid(),
          fc.oneof(fc.constant(new UnableToHandleCommand({})), fc.commentError()),
        ],
        ([id, locale, user, prereview, commentId, error]) =>
          Effect.gen(function* () {
            const actual = yield* _.StartNow({ id })

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              status: StatusCodes.ServiceUnavailable,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'main',
              js: [],
            })
          }).pipe(
            Effect.provideService(Locale, locale),
            Effect.provide(Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(commentId) })),
            Effect.provideService(Comments.HandleCommentCommand, () => error),
            Effect.provideService(Comments.GetNextExpectedCommandForUser, () =>
              Effect.succeed(new Comments.ExpectedToStartAComment()),
            ),
            Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
            Effect.provide(
              Layer.mock(PreprintReviews.PreprintReviews, {
                getPublishedPreprintReview: () => Effect.succeed(prereview),
              }),
            ),
            Effect.provideService(LoggedInUser, user),
          ),
      )
    })

    it.effect.prop(
      'when they have started a comment',
      [
        fc.oneof(fc.integer(), fc.uuid()),
        fc.supportedLocale(),
        fc.user(),
        fc.publishedPreprintReviewOfAnyPreprint(),
        fc.uuid(),
      ],
      ([id, locale, user, prereview, commentId]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: Routes.WriteCommentStartNow.href({ id: prereview.id }),
            status: StatusCodes.OK,
            title: expect.anything(),
            nav: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
          Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUser, () =>
            Effect.succeed(new Comments.ExpectedToEnterAComment({ commentId })),
          ),
          Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => Effect.succeed(prereview),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      'when the PREreview was removed',
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.user()],
      ([id, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            status: StatusCodes.NotFound,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
          Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUser, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => new PreprintReviews.PrereviewWasRemoved(),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      "when the comment can't be loaded",
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.user(), fc.publishedPreprintReviewOfAnyPreprint()],
      ([id, locale, user, prereview]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            status: StatusCodes.ServiceUnavailable,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
          Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUser, () => new Queries.UnableToQuery({})),
          Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => Effect.succeed(prereview),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      "when the PREreview isn't found",
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.user()],
      ([id, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            status: StatusCodes.NotFound,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
          Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUser, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsNotFound(),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      "when the PREreview can't be loaded",
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.user()],
      ([id, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.StartNow({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            status: StatusCodes.ServiceUnavailable,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
          Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUser, shouldNotBeCalled),
          Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsUnavailable({}),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )
  })

  it.effect.prop("when there isn't a user", [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale()], ([id, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.StartNow({ id })

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: Routes.WriteCommentStartNow.href({ id }),
      })
    }).pipe(
      Effect.provideService(Locale, locale),
      Effect.provide(Layer.mock(Uuid.GenerateUuid, {})),
      Effect.provideService(Comments.HandleCommentCommand, shouldNotBeCalled),
      Effect.provideService(Comments.GetNextExpectedCommandForUser, shouldNotBeCalled),
      Effect.provideService(Comments.GetNextExpectedCommandForUserOnAComment, shouldNotBeCalled),
      Effect.provide(Layer.mock(PreprintReviews.PreprintReviews, {})),
    ),
  )
})
