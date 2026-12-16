import { Effect, Layer, Option } from 'effect'
import { Locale } from '../../../src/Context.ts'
import { Comments, CommentsAreUnavailable } from '../../../src/Domain/Comments/index.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { PublicPersona } from '../../../src/Domain/Prereviewers/index.ts'
import { html } from '../../../src/html.ts'
import * as Routes from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { Name } from '../../../src/types/Name.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import * as _ from '../../../src/WebApp/PreprintReviewPage/index.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it } from '../../vitest.ts'

const publishedComment = fc.record({
  author: fc.persona(),
  comment: fc.html(),
  commentId: fc.uuid(),
  competingInterests: fc.maybe(fc.nonEmptyString()),
  doi: fc.doi(),
  id: fc.integer(),
  language: fc.languageCode(),
  license: fc.constant('CC-BY-4.0' as const),
  publishedAt: fc.instant(),
})

const review = new PreprintReviews.PublishedPreprintReview({
  authors: {
    named: [new PublicPersona({ name: Option.some(Name('Josiah Carberry')), orcidId: OrcidId('0000-0002-1825-0097') })],
    anonymous: 0,
  },
  competingInterests: { _tag: 'NotAnswered' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  doi: Doi('10.5281/zenodo.12345'),
  id: 12345,
  license: 'CC-BY-4.0',
  live: false,
  preprint: new PreprintReviews.AvailablePreprint({
    id: new BiorxivPreprintId({ value: Doi('10.1101/abcde') }),
    language: 'en',
    title: html`A preprint`,
    url: new URL('https://www.biorxiv.org/content/10.1101/abcde'),
  }),
  published: Temporal.PlainDate.from('2026-11-10'),
  requested: false,
  topics: [],
  useOfAi: { _tag: 'NotAnswered' },
})

describe('PreprintReviewPage', () => {
  it.effect.prop(
    'when the review can be loaded',
    [fc.supportedLocale(), fc.oneof(fc.integer(), fc.uuid()), fc.array(publishedComment)],
    ([locale, id, comments]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewPage({ id })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          canonical: Routes.Review.href({ id }),
          status: StatusCodes.OK,
          title: expect.anything(),
          description: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'prereview',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
          Layer.mock(Comments, { getPublishedCommentsForAPrereview: () => Effect.succeed(comments) }),
        ]),
        Effect.provideService(Locale, locale),
      ),
  )

  it.effect.prop('when the review is not found', [fc.supportedLocale(), fc.integer()], ([locale, id]) =>
    Effect.gen(function* () {
      const actual = yield* _.PreprintReviewPage({ id })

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
        Layer.mock(PreprintReviews.PreprintReviews, {
          getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsNotFound(),
        }),
        Layer.mock(Comments, {}),
      ]),
      Effect.provideService(Locale, locale),
    ),
  )

  it.effect.prop('when the review was removed', [fc.supportedLocale(), fc.integer()], ([locale, id]) =>
    Effect.gen(function* () {
      const actual = yield* _.PreprintReviewPage({ id })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.Gone,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(PreprintReviews.PreprintReviews, {
          getPublishedPreprintReview: () => new PreprintReviews.PrereviewWasRemoved(),
        }),
        Layer.mock(Comments, {}),
      ]),
      Effect.provideService(Locale, locale),
    ),
  )

  it.effect.prop("when the review can't be loaded", [fc.supportedLocale(), fc.integer()], ([locale, id]) =>
    Effect.gen(function* () {
      const actual = yield* _.PreprintReviewPage({ id })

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
        Layer.mock(PreprintReviews.PreprintReviews, {
          getPublishedPreprintReview: () => new PreprintReviews.PrereviewIsUnavailable({}),
        }),
        Layer.mock(Comments, {}),
      ]),
      Effect.provideService(Locale, locale),
    ),
  )

  it.effect.prop("when the comments can't be loaded", [fc.supportedLocale(), fc.integer()], ([locale, id]) =>
    Effect.gen(function* () {
      const actual = yield* _.PreprintReviewPage({ id })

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
        Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
        Layer.mock(Comments, { getPublishedCommentsForAPrereview: () => new CommentsAreUnavailable({}) }),
      ]),
      Effect.provideService(Locale, locale),
    ),
  )
})
