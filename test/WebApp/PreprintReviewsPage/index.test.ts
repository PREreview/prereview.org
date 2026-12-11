import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import { Locale } from '../../../src/Context.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { UnableToQuery } from '../../../src/EventSourcing/Queries.ts'
import { preprintReviewsMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/PreprintReviewsPage/index.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it } from '../../vitest.ts'

const preprintPrereview = fc.record({
  authors: fc.record({
    named: fc.nonEmptyArray(fc.record({ name: fc.name(), orcid: fc.orcidId() }, { requiredKeys: ['name'] })),
    anonymous: fc.integer({ min: 0 }),
  }),
  id: fc.integer(),
  language: fc.option(fc.languageCode(), { nil: undefined }),
  text: fc.html(),
})

const answer = fc.constantFrom('yes', 'unsure', 'not applicable', 'no')

const rapidPrereview = fc.record({
  author: fc.persona(),
  questions: fc.record({
    availableCode: answer,
    availableData: answer,
    coherent: answer,
    ethics: answer,
    future: answer,
    limitations: answer,
    methods: answer,
    newData: answer,
    novel: answer,
    peerReview: answer,
    recommend: answer,
    reproducibility: answer,
  }),
})

describe('PreprintReviewsPage', () => {
  it.effect.prop(
    'when the reviews can be loaded',
    [fc.supportedLocale(), fc.preprint(), fc.array(preprintPrereview), fc.array(rapidPrereview)],
    ([locale, preprint, prereviews, rapidPrereviews]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewsPage({ id: preprint.id })

        expect(actual).toStrictEqual({
          _tag: 'TwoUpPageResponse',
          canonical: format(preprintReviewsMatch.formatter, { id: preprint.id }),
          title: expect.anything(),
          description: expect.anything(),
          h1: expect.anything(),
          aside: expect.anything(),
          main: expect.anything(),
          type: 'preprint',
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getForPreprint: () => Effect.succeed(prereviews),
            getRapidPrereviewsForAPreprint: () => Effect.succeed(rapidPrereviews),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the rapid PREreviews cannot be loaded',
    [fc.supportedLocale(), fc.preprint(), fc.array(preprintPrereview)],
    ([locale, preprint, prereviews]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewsPage({ id: preprint.id })

        expect(actual).toStrictEqual({
          _tag: 'TwoUpPageResponse',
          canonical: format(preprintReviewsMatch.formatter, { id: preprint.id }),
          title: expect.anything(),
          description: expect.anything(),
          h1: expect.anything(),
          aside: expect.anything(),
          main: expect.anything(),
          type: 'preprint',
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getForPreprint: () => Effect.succeed(prereviews),
            getRapidPrereviewsForAPreprint: () => new UnableToQuery({}),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint is not found',
    [fc.supportedLocale(), fc.indeterminatePreprintId()],
    ([locale, preprintId]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewsPage({ id: preprintId })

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
          Layer.mock(Preprints, { getPreprint: () => new PreprintIsNotFound({}) }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint is unavailable',
    [fc.supportedLocale(), fc.indeterminatePreprintId()],
    ([locale, preprintId]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewsPage({ id: preprintId })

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
          Layer.mock(Preprints, { getPreprint: () => new PreprintIsUnavailable({}) }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop(
    'when the reviews cannot be loaded',
    [fc.supportedLocale(), fc.preprint(), fc.array(rapidPrereview)],
    ([locale, preprint, rapidPrereviews]) =>
      Effect.gen(function* () {
        const actual = yield* _.PreprintReviewsPage({ id: preprint.id })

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
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getForPreprint: () => new PreprintReviews.PrereviewsAreUnavailable(),
            getRapidPrereviewsForAPreprint: () => Effect.succeed(rapidPrereviews),
          }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )
})
