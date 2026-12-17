import { Effect, Equal, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { UnknownPreprintReview } from '../../../../src/Domain/PreprintReviews/GetPublicationStatusOfAPreprintReview/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/ReviewAPreprintFlow/ReviewBeingPublishedPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('ReviewBeingPublishedPage', () => {
  describe('when the preprint review is by the user', () => {
    it.effect.prop(
      'when the preprint review is being published',
      [fc.uuid(), fc.supportedLocale(), fc.user()],
      ([preprintReviewId, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual({
            _tag: 'StreamlinePageResponse',
            canonical: Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId }),
            status: StatusCodes.OK,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: ['poll-redirect.js'],
          })
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({
                  authorId: user.orcid,
                  status: { _tag: 'BeingPublished', requestedAt: Temporal.Instant.from('2026-12-17T10:00:00Z') },
                }),
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      'when the preprint review has been published',
      [fc.uuid(), fc.supportedLocale(), fc.user()],
      ([preprintReviewId, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: Routes.ReviewAPreprintReviewPublished.href({ preprintReviewId }),
          })
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({ authorId: user.orcid, status: { _tag: 'Published' } }),
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
        ),
    )

    it.effect.prop(
      "when the preprint review's publication hasn't been requested",
      [fc.uuid(), fc.supportedLocale(), fc.user()],
      ([preprintReviewId, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            status: StatusCodes.NotFound,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({ authorId: user.orcid, status: { _tag: 'NotRequested' } }),
            }),
          ),
          Effect.provideService(Locale, locale),
          Effect.provideService(LoggedInUser, user),
        ),
    )
  })

  it.effect.prop(
    'when the preprint review is by a different user',
    [
      fc.uuid(),
      fc.supportedLocale(),
      fc.tuple(fc.user(), fc.orcidId()).filter(([user, author]) => !Equal.equals(user.orcid, author)),
      fc.constantFrom(
        { _tag: 'NotRequested' },
        { _tag: 'BeingPublished', requestedAt: Temporal.Instant.from('2026-12-17T10:00:00Z') },
        { _tag: 'Published' },
      ),
    ],
    ([preprintReviewId, locale, [user, author], status]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () => Effect.succeed({ authorId: author, status }),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
      ),
  )

  it.effect.prop(
    "when the preprint review hasn't been imported",
    [fc.uuid(), fc.supportedLocale(), fc.user()],
    ([preprintReviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () => new UnknownPreprintReview(),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
      ),
  )

  it.effect.prop(
    "when the preprint review can't be queried",
    [fc.uuid(), fc.supportedLocale(), fc.user()],
    ([preprintReviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide(
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublicationStatusOfAPreprintReview: () => new Queries.UnableToQuery({}),
          }),
        ),
        Effect.provideService(Locale, locale),
        Effect.provideService(LoggedInUser, user),
      ),
  )
})
