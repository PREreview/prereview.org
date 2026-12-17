import { Effect, Equal, Layer } from 'effect'
import { TestClock } from 'effect/testing'
import { Locale } from '../../../../src/Context.ts'
import { UnknownPreprintReview } from '../../../../src/Domain/PreprintReviews/GetPublicationStatusOfAPreprintReview/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import { DefaultLocale } from '../../../../src/locales/index.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { OrcidId, Uuid } from '../../../../src/types/index.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/ReviewAPreprintFlow/ReviewBeingPublishedPage/index.ts'
import {
  ReviewBeingPublishedPartial as MakePartial,
  ReviewPublishedPartial as MakePublishedPartial,
  ReviewBeingPublishedPage as MakeResponse,
} from '../../../../src/WebApp/ReviewAPreprintFlow/ReviewBeingPublishedPage/ReviewBeingPublishedPage.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')
const requestedAt = Temporal.Instant.from('2026-12-17T10:00:00Z')
const user = { orcid: OrcidId.OrcidId('0000-0002-1825-0097') }

describe('ReviewBeingPublishedPage', () => {
  describe('when the preprint review is by the user', () => {
    describe('when the preprint review is being published', () => {
      it.effect.each([
        ['just now', { seconds: 0 }, 'Short'],
        ['nearly half a minute ago', { seconds: 29 }, 'Short'],
        ['half a minute ago', { seconds: 30 }, 'Long'],
        ['a day ago', { hours: 24 }, 'Long'],
      ] as const)('requested %s', ([, waited, waitTime]) =>
        Effect.gen(function* () {
          yield* TestClock.setTime(requestedAt.add(waited).epochMilliseconds)

          const page = yield* _.ReviewBeingPublishedPage({ preprintReviewId })
          const partial = yield* _.ReviewBeingPublishedPage({ preprintReviewId, partial: true })

          expect(page).toStrictEqual(MakeResponse({ preprintReviewId, waitTime, locale: DefaultLocale }))
          expect(partial).toStrictEqual(MakePartial({ preprintReviewId, waitTime, locale: DefaultLocale }))
        }).pipe(
          Effect.provide(
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPublicationStatusOfAPreprintReview: () =>
                Effect.succeed({ authorId: user.orcid, status: { _tag: 'BeingPublished', requestedAt } }),
            }),
          ),
          Effect.provideService(Locale, DefaultLocale),
          Effect.provideService(LoggedInUser, user),
        ),
      )
    })

    it.effect.prop(
      'when the preprint review has been published, for the partial',
      [fc.uuid(), fc.supportedLocale(), fc.user()],
      ([preprintReviewId, locale, user]) =>
        Effect.gen(function* () {
          const actual = yield* _.ReviewBeingPublishedPage({ preprintReviewId, partial: true })

          expect(actual).toStrictEqual(MakePublishedPartial({ preprintReviewId, locale }))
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
