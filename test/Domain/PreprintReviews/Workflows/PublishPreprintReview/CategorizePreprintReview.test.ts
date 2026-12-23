import { Effect, Layer, Option, Result } from 'effect'
import { UnknownPreprintReview } from '../../../../../src/Domain/PreprintReviews/GetPreprintReviewToCategorize/Query.ts'
import * as PreprintReviews from '../../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../../src/Domain/PreprintReviews/Workflows/PublishPreprintReview/CategorizePreprintReview.ts'
import * as Preprints from '../../../../../src/Domain/Preprints/index.ts'
import { OpenAlex } from '../../../../../src/ExternalApis/index.ts'
import { LanguageDetection, OpenAlexWorks } from '../../../../../src/ExternalInteractions/index.ts'
import { html } from '../../../../../src/html.ts'
import { Doi, NonEmptyString, Uuid } from '../../../../../src/types/index.ts'
import { describe, expect, it, vi } from '../../../../vitest.ts'

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const preprintId = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') })

const determinatePreprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/abcde') })

const fullReview = { preprintId, content: { _tag: 'Full', text: html`<p>Olá</p>` } } as const

const structuredReview = {
  preprintId,
  content: {
    _tag: 'Structured',
    introductionMatches: { answer: 'yes', comment: Option.some(NonEmptyString.NonEmptyString('Um comentário')) },
    methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
    conclusionsSupported: { answer: 'highly-supported', comment: Option.some(NonEmptyString.NonEmptyString('Outro')) },
    dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
    findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
    advancingKnowledge: { answer: 'highly', comment: Option.none() },
    languageEditing: { answer: 'no', comment: Option.none() },
    wouldRecommend: { answer: 'yes', comment: Option.none() },
    readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
  },
} as const

const structuredReviewWithoutComments = {
  preprintId,
  content: {
    _tag: 'Structured',
    introductionMatches: { answer: 'yes', comment: Option.none() },
    methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
    conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
    dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
    findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
    advancingKnowledge: { answer: 'highly', comment: Option.none() },
    languageEditing: { answer: 'no', comment: Option.none() },
    wouldRecommend: { answer: 'yes', comment: Option.none() },
    readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
  },
} as const

describe('CategorizePreprintReview', () => {
  it.effect('categorizes a review', () =>
    Effect.gen(function* () {
      const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
        () => Effect.void,
      )
      const detectLanguage = vi.fn<typeof LanguageDetection.LanguageDetection.Service.detectLanguage>(() =>
        Effect.succeed('pt'),
      )

      const actual = yield* Effect.result(_.CategorizePreprintReview(preprintReviewId)).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => Effect.succeed(fullReview),
            categorizePreprintReview,
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed(['11251']) }),
          Layer.mock(Preprints.Preprints, { getPreprintId: () => Effect.succeed(determinatePreprintId) }),
        ]),
      )

      expect(actual).toStrictEqual(Result.void)
      expect(detectLanguage).toHaveBeenCalledWith(fullReview.content.text)
      expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'pt', topics: ['11251'] })
    }),
  )

  it.effect("detects a structured review's language from its comments", () =>
    Effect.gen(function* () {
      const detectLanguage = vi.fn<typeof LanguageDetection.LanguageDetection.Service.detectLanguage>(() =>
        Effect.succeed('pt'),
      )

      yield* _.CategorizePreprintReview(preprintReviewId).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => Effect.succeed(structuredReview),
            categorizePreprintReview: () => Effect.void,
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
          Layer.mock(Preprints.Preprints, { getPreprintId: () => Effect.succeed(determinatePreprintId) }),
        ]),
      )

      expect(detectLanguage).toHaveBeenCalledWith('Um comentário\n\nOutro')
    }),
  )

  describe('when a structured review has no comments', () => {
    it.effect("uses the preprint's language", () =>
      Effect.gen(function* () {
        const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
          () => Effect.void,
        )

        yield* _.CategorizePreprintReview(preprintReviewId).pipe(
          Effect.provide([
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReviewToCategorize: () => Effect.succeed(structuredReviewWithoutComments),
              categorizePreprintReview,
            }),
            Layer.mock(LanguageDetection.LanguageDetection, {}),
            Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
            Layer.mock(Preprints.Preprints, {
              getPreprintId: () => Effect.succeed(determinatePreprintId),
              getPreprintTitle: () =>
                Effect.succeed(
                  Preprints.PreprintTitle({ id: determinatePreprintId, language: 'es', title: html`Título` }),
                ),
            }),
          ]),
        )

        expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'es', topics: [] })
      }),
    )

    it.effect("uses English when the preprint's language isn't supported", () =>
      Effect.gen(function* () {
        const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
          () => Effect.void,
        )

        yield* _.CategorizePreprintReview(preprintReviewId).pipe(
          Effect.provide([
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReviewToCategorize: () => Effect.succeed(structuredReviewWithoutComments),
              categorizePreprintReview,
            }),
            Layer.mock(LanguageDetection.LanguageDetection, {}),
            Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
            Layer.mock(Preprints.Preprints, {
              getPreprintId: () => Effect.succeed(determinatePreprintId),
              getPreprintTitle: () =>
                Effect.succeed(
                  Preprints.PreprintTitle({ id: determinatePreprintId, language: 'de', title: html`Titel` }),
                ),
            }),
          ]),
        )

        expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'en', topics: [] })
      }),
    )

    it.effect('uses English when a withdrawn preprint has no title', () =>
      Effect.gen(function* () {
        const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
          () => Effect.void,
        )

        yield* _.CategorizePreprintReview(preprintReviewId).pipe(
          Effect.provide([
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReviewToCategorize: () => Effect.succeed(structuredReviewWithoutComments),
              categorizePreprintReview,
            }),
            Layer.mock(LanguageDetection.LanguageDetection, {}),
            Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
            Layer.mock(Preprints.Preprints, {
              getPreprintId: () => Effect.succeed(determinatePreprintId),
              getPreprintTitle: () => Effect.succeed(Preprints.WithdrawnPreprintTitle({ id: determinatePreprintId })),
            }),
          ]),
        )

        expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'en', topics: [] })
      }),
    )

    it.effect("fails when the preprint's language is unavailable", () =>
      Effect.gen(function* () {
        const error = new Preprints.PreprintIsUnavailable({})

        const actual = yield* Effect.result(_.CategorizePreprintReview(preprintReviewId)).pipe(
          Effect.provide([
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReviewToCategorize: () => Effect.succeed(structuredReviewWithoutComments),
            }),
            Layer.mock(LanguageDetection.LanguageDetection, {}),
            Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
            Layer.mock(Preprints.Preprints, {
              getPreprintId: () => Effect.succeed(determinatePreprintId),
              getPreprintTitle: () => error,
            }),
          ]),
        )

        expect(actual).toStrictEqual(
          Result.fail(new PreprintReviews.FailedToCategorizePreprintReview({ cause: error })),
        )
      }),
    )
  })

  it.effect('has no topics for a preprint without a DOI', () =>
    Effect.gen(function* () {
      const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
        () => Effect.void,
      )

      yield* _.CategorizePreprintReview(preprintReviewId).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () =>
              Effect.succeed({ ...fullReview, preprintId: new Preprints.PhilsciPreprintId({ value: 12345 }) }),
            categorizePreprintReview,
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage: () => Effect.succeed('pt') }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
          Layer.mock(Preprints.Preprints, {
            getPreprintId: () => Effect.succeed(new Preprints.PhilsciPreprintId({ value: 12345 })),
          }),
        ]),
      )

      expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'pt', topics: [] })
    }),
  )

  it.effect('fails when the review is unknown', () =>
    Effect.gen(function* () {
      const actual = yield* Effect.result(_.CategorizePreprintReview(preprintReviewId)).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => new UnknownPreprintReview(),
          }),
          Layer.mock(LanguageDetection.LanguageDetection, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
          Layer.mock(Preprints.Preprints, {}),
        ]),
      )

      expect(actual).toStrictEqual(
        Result.fail(new PreprintReviews.FailedToCategorizePreprintReview({ cause: new UnknownPreprintReview() })),
      )
    }),
  )

  it.effect("fails when the language can't be detected", () =>
    Effect.gen(function* () {
      const error = new LanguageDetection.UnableToDetectLanguage({})

      const actual = yield* Effect.result(_.CategorizePreprintReview(preprintReviewId)).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => Effect.succeed(fullReview),
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage: () => error }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
          Layer.mock(Preprints.Preprints, { getPreprintId: () => Effect.succeed(determinatePreprintId) }),
        ]),
      )

      expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToCategorizePreprintReview({ cause: error })))
    }),
  )

  it.effect('tries again when the topics are unavailable', () =>
    Effect.gen(function* () {
      const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
        () => Effect.void,
      )
      const getTopics = vi.fn<typeof OpenAlexWorks.OpenAlexWorks.Service.getTopics>()
      getTopics.mockReturnValueOnce(new OpenAlex.WorkIsUnavailable({})).mockReturnValueOnce(Effect.succeed(['11251']))

      yield* _.CategorizePreprintReview(preprintReviewId).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => Effect.succeed(fullReview),
            categorizePreprintReview,
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage: () => Effect.succeed('pt') }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics }),
          Layer.mock(Preprints.Preprints, { getPreprintId: () => Effect.succeed(determinatePreprintId) }),
        ]),
      )

      expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'pt', topics: ['11251'] })
    }),
  )

  it.effect('has no topics when they stay unavailable', () =>
    Effect.gen(function* () {
      const categorizePreprintReview = vi.fn<typeof PreprintReviews.PreprintReviews.Service.categorizePreprintReview>(
        () => Effect.void,
      )
      const getTopics = vi.fn<typeof OpenAlexWorks.OpenAlexWorks.Service.getTopics>(
        () => new OpenAlex.WorkIsUnavailable({}),
      )

      yield* _.CategorizePreprintReview(preprintReviewId).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPreprintReviewToCategorize: () => Effect.succeed(fullReview),
            categorizePreprintReview,
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguage: () => Effect.succeed('pt') }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics }),
          Layer.mock(Preprints.Preprints, { getPreprintId: () => Effect.succeed(determinatePreprintId) }),
        ]),
      )

      expect(getTopics).toHaveBeenCalledTimes(3)
      expect(categorizePreprintReview).toHaveBeenCalledWith({ preprintReviewId, language: 'pt', topics: [] })
    }),
  )
})
