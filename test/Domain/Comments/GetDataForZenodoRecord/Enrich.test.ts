import { Effect, Layer, Option } from 'effect'
import * as _ from '../../../../src/Domain/Comments/GetDataForZenodoRecord/Enrich.ts'
import type { DataForZenodoRecordDetails } from '../../../../src/Domain/Comments/GetDataForZenodoRecord/Query.ts'
import {
  NoLongerAvailablePreprint,
  PreprintReviews,
  PrereviewIsNotFound,
  PrereviewIsUnavailable,
  PrereviewWasRemoved,
  PublishedPreprintReview,
  WithdrawnPreprint,
} from '../../../../src/Domain/PreprintReviews/index.ts'
import { Prereviewers, UnableToGetPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { LanguageDetection } from '../../../../src/ExternalInteractions/index.ts'
import { html } from '../../../../src/html.ts'
import { PublicUrl } from '../../../../src/public-url.ts'
import { NonEmptyString, OrcidId } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { expect, it, vi } from '../../../vitest.ts'

const details = {
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  prereviewId: 12345,
  comment: html`<p>Some comment.</p>`,
  competingInterests: Option.some(NonEmptyString.NonEmptyString('Some competing interests')),
} satisfies DataForZenodoRecordDetails

it.effect.prop(
  'enriches the details',
  [fc.publicPersona(), fc.publishedPreprintReview(), fc.availablePreprint()],
  ([persona, prereview, preprint]) =>
    Effect.gen(function* () {
      const getPublicPersona = vi.fn<(typeof Prereviewers.Service)['getPublicPersona']>(() => Effect.succeed(persona))
      const getPublishedPreprintReview = vi.fn<(typeof PreprintReviews.Service)['getPublishedPreprintReview']>(() =>
        Effect.succeed(new PublishedPreprintReview({ ...prereview, preprint })),
      )
      const detectLanguageFrom = vi.fn<(typeof LanguageDetection.LanguageDetection.Service)['detectLanguageFrom']>(() =>
        Effect.succeed('es'),
      )

      const actual = yield* _.Enrich(details).pipe(
        Effect.provide([
          Layer.mock(Prereviewers, { getPublicPersona }),
          Layer.mock(PreprintReviews, { getPublishedPreprintReview }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom }),
          Layer.succeed(PublicUrl, new URL('http://example.com')),
        ]),
      )

      expect(actual).toStrictEqual({
        author: persona,
        comment: details.comment,
        competingInterests: details.competingInterests,
        language: Option.some('es'),
        prereview: {
          doi: prereview.doi,
          url: new URL(`http://example.com/reviews/${prereview.id}`),
          preprint: { id: preprint.id, title: preprint.title },
        },
      })
      expect(getPublicPersona).toHaveBeenCalledWith(details.authorId)
      expect(getPublishedPreprintReview).toHaveBeenCalledWith(details.prereviewId)
      expect(detectLanguageFrom).toHaveBeenCalledWith(
        expect.toSatisfy(
          (languages: ReadonlyArray<string>) => [...languages].sort().join() === ['ar', 'en', 'es', 'fr', 'pt'].join(),
        ),
        details.comment,
      )
    }),
)

it.effect.prop(
  'when the preprint has been withdrawn',
  [fc.publicPersona(), fc.publishedPreprintReview(), fc.preprintId(), fc.languageCode(), fc.html()],
  ([persona, prereview, preprintId, language, title]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details).pipe(
        Effect.provide([
          Layer.mock(Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(PreprintReviews, {
            getPublishedPreprintReview: () =>
              Effect.succeed(
                new PublishedPreprintReview({
                  ...prereview,
                  preprint: new WithdrawnPreprint({ id: preprintId, title: { language, text: title } }),
                }),
              ),
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom: () => Effect.succeed('en') }),
          Layer.succeed(PublicUrl, new URL('http://example.com')),
        ]),
      )

      expect(actual.prereview.preprint).toStrictEqual({ id: preprintId, title })
    }),
)

it.effect.prop(
  "when the preprint's title isn't known",
  [
    fc.publicPersona(),
    fc.publishedPreprintReview(),
    fc.oneof(
      fc.preprintId().map(id => new WithdrawnPreprint({ id })),
      fc.indeterminatePreprintId().map(id => new NoLongerAvailablePreprint({ id })),
    ),
  ],
  ([persona, prereview, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details).pipe(
        Effect.provide([
          Layer.mock(Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(PreprintReviews, {
            getPublishedPreprintReview: () => Effect.succeed(new PublishedPreprintReview({ ...prereview, preprint })),
          }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom: () => Effect.succeed('en') }),
          Layer.succeed(PublicUrl, new URL('http://example.com')),
        ]),
      )

      expect(actual.prereview.preprint).toStrictEqual({ id: preprint.id })
    }),
)

it.effect.prop("when the persona can't be found", [fc.publishedPreprintReview()], ([prereview]) =>
  Effect.gen(function* () {
    const error = new UnableToGetPersona({})

    const actual = yield* Effect.flip(_.Enrich(details)).pipe(
      Effect.provide([
        Layer.mock(Prereviewers, { getPublicPersona: () => Effect.fail(error) }),
        Layer.mock(PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(prereview) }),
        Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom: () => Effect.succeed('en') }),
        Layer.succeed(PublicUrl, new URL('http://example.com')),
      ]),
    )

    expect(actual).toStrictEqual(error)
  }),
)

it.effect.prop(
  "when the PREreview can't be found",
  [
    fc.publicPersona(),
    fc.constantFrom(new PrereviewIsNotFound(), new PrereviewIsUnavailable({}), new PrereviewWasRemoved()),
  ],
  ([persona, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(details)).pipe(
        Effect.provide([
          Layer.mock(Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(PreprintReviews, { getPublishedPreprintReview: () => Effect.fail(error) }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom: () => Effect.succeed('en') }),
          Layer.succeed(PublicUrl, new URL('http://example.com')),
        ]),
      )

      expect(actual).toStrictEqual(error)
    }),
)

it.effect.prop(
  "when the language isn't one we support",
  [
    fc.publicPersona(),
    fc.publishedPreprintReview(),
    fc.constantFrom(Effect.succeed('de' as const), Effect.fail(new LanguageDetection.UnableToDetectLanguage({}))),
  ],
  ([persona, prereview, detected]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(details).pipe(
        Effect.provide([
          Layer.mock(Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(prereview) }),
          Layer.mock(LanguageDetection.LanguageDetection, { detectLanguageFrom: () => detected }),
          Layer.succeed(PublicUrl, new URL('http://example.com')),
        ]),
      )

      expect(actual.language).toStrictEqual(Option.none())
    }),
)
