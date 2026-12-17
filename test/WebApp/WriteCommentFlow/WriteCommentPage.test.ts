import { Effect, identity, Layer } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import * as Routes from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../src/user.ts'
import * as _ from '../../../src/WebApp/WriteCommentFlow/WriteCommentPage/index.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('WriteCommentPage', () => {
  describe('when the data can be loaded', () => {
    it.effect.prop(
      'when the user is logged in',
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.user(), fc.publishedPreprintReviewOfAnyPreprint()],
      ([id, locale, user, prereview]) =>
        Effect.gen(function* () {
          const actual = yield* _.WriteCommentPage({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: Routes.WriteComment.href({ id: prereview.id }),
            status: StatusCodes.OK,
            title: expect.anything(),
            nav: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => Effect.succeed(prereview),
            }),
          ),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      "when the user isn't logged in",
      [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.publishedPreprintReviewOfAnyPreprint()],
      ([id, locale, prereview]) =>
        Effect.gen(function* () {
          const actual = yield* _.WriteCommentPage({ id })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: Routes.WriteComment.href({ id: prereview.id }),
            status: StatusCodes.OK,
            title: expect.anything(),
            nav: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provideService(Locale, locale),
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublishedPreprintReview: () => Effect.succeed(prereview),
            }),
          ),
        ),
    )
  })

  it.effect.prop(
    'when the PREreview was removed',
    [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.option(fc.user(), { nil: undefined })],
    ([id, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.WriteCommentPage({ id })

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
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: () => new PreprintReviews.PrereviewWasRemoved(),
          }),
        ),
        user ? Effect.provideService(LoggedInUser, user) : identity,
      ),
  )

  it.effect.prop(
    "when the PREreview isn't found",
    [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.option(fc.user(), { nil: undefined })],
    ([id, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.WriteCommentPage({ id })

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
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsNotFound(),
          }),
        ),
        user ? Effect.provideService(LoggedInUser, user) : identity,
      ),
  )

  it.effect.prop(
    "when the PREreview can't be loaded",
    [fc.oneof(fc.integer(), fc.uuid()), fc.supportedLocale(), fc.option(fc.user(), { nil: undefined })],
    ([id, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.WriteCommentPage({ id })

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
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsUnavailable({}),
          }),
        ),
        user ? Effect.provideService(LoggedInUser, user) : identity,
      ),
  )
})
