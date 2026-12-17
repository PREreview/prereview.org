import { Array, Effect, Equal, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { UnknownPreprintReview } from '../../../../src/Domain/PreprintReviews/GetPublicationStatusOfAPreprintReview/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import { PublicUrl } from '../../../../src/public-url.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/ReviewAPreprintFlow/ReviewPublishedPage/index.ts'
import { ReviewPublishedPage as MakeResponse } from '../../../../src/WebApp/ReviewAPreprintFlow/ReviewPublishedPage/ReviewPublishedPage.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const notFound = {
  _tag: 'PageResponse',
  status: StatusCodes.NotFound,
  title: expect.anything(),
  main: expect.anything(),
  skipToLabel: 'main',
  js: [],
}

const havingProblems = {
  _tag: 'PageResponse',
  status: StatusCodes.ServiceUnavailable,
  title: expect.anything(),
  main: expect.anything(),
  skipToLabel: 'main',
  js: [],
}

describe('ReviewPublishedPage', () => {
  describe('when the preprint review is by the user', () => {
    it.effect.prop(
      'when the preprint review has been published',
      [fc.uuid(), fc.publishedPreprintReview(), fc.supportedLocale(), fc.user(), fc.origin()],
      ([preprintReviewId, review, locale, user, publicUrl]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual(
            MakeResponse({
              doi: review.doi,
              persona: Array.headNonEmpty(review.authors.named)._tag === 'PublicPersona' ? 'public' : 'pseudonym',
              hasOtherAuthors: review.authors.named.length > 1 || review.authors.anonymous > 0,
              preprint:
                review.preprint._tag === 'AvailablePreprint'
                  ? { id: review.preprint.id, title: review.preprint.title }
                  : expect.anything(),
              url: new URL(Routes.Review.href({ id: preprintReviewId }), publicUrl),
              locale,
            }),
          )
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({ authorId: user.orcid, status: { _tag: 'Published' } }),
              getPublishedPreprintReview: () => Effect.succeed(review),
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
          Effect.provideService(PublicUrl, publicUrl),
        ),
    )

    it.effect.prop(
      "when the preprint review hasn't been published",
      [
        fc.uuid(),
        fc.supportedLocale(),
        fc.user(),
        fc.origin(),
        fc.constantFrom(
          { _tag: 'NotRequested' },
          { _tag: 'BeingPublished', requestedAt: Temporal.Instant.from('2026-12-17T10:00:00Z') },
        ),
      ],
      ([preprintReviewId, locale, user, publicUrl, status]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual(notFound)
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () => Effect.succeed({ authorId: user.orcid, status }),
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
          Effect.provideService(PublicUrl, publicUrl),
        ),
    )

    it.effect.prop(
      "when the published preprint review can't be loaded",
      [
        fc.uuid(),
        fc.supportedLocale(),
        fc.user(),
        fc.origin(),
        fc.constantFrom(
          [new PreprintReviews.PrereviewIsNotFound(), notFound] as const,
          [new PreprintReviews.PrereviewWasRemoved(), notFound] as const,
          [new PreprintReviews.PrereviewIsUnavailable({}), havingProblems] as const,
        ),
      ],
      ([preprintReviewId, locale, user, publicUrl, [error, expected]]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual(expected)
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({ authorId: user.orcid, status: { _tag: 'Published' } }),
              getPublishedPreprintReview: () => error,
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
          Effect.provideService(PublicUrl, publicUrl),
        ),
    )
  })

  it.effect.prop(
    'when the preprint review is by a different user',
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.tuple(fc.user(), fc.orcidId()).filter(([user, author]) => !Equal.equals(user.orcid, author)),
      fc.origin(),
    ],
    ([preprintReviewId, locale, [user, author], publicUrl]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual(notFound)
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () =>
              Effect.succeed({ authorId: author, status: { _tag: 'Published' } }),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
        Effect.provideService(PublicUrl, publicUrl),
      ),
  )

  it.effect.prop(
    "when the preprint review hasn't been imported",
    [fc.uuid(), fc.supportedLocale(), fc.user(), fc.origin()],
    ([preprintReviewId, locale, user, publicUrl]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual(notFound)
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () => new UnknownPreprintReview(),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
        Effect.provideService(PublicUrl, publicUrl),
      ),
  )

  it.effect.prop(
    "when the preprint review can't be queried",
    [fc.uuid(), fc.supportedLocale(), fc.user(), fc.origin()],
    ([preprintReviewId, locale, user, publicUrl]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual(havingProblems)
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () => new Queries.UnableToQuery({}),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
        Effect.provideService(PublicUrl, publicUrl),
      ),
  )
})
