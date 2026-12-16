import { Effect, Layer, Option } from 'effect'
import { Locale } from '../../../src/Context.ts'
import * as _ from '../../../src/Domain/PreprintReviews/legacy-publish-review.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import { LanguageDetection } from '../../../src/ExternalInteractions/index.ts'
import { describe, expect, it } from '../../vitest.ts'
import * as fc from '../../WebApp/write-review/fc.ts'

describe('completedFormToNewPrereview', () => {
  it.effect.prop(
    'includes details of the use of AI',
    [
      fc.completedForm({ generativeAiIdeas: fc.constant('yes'), generativeAiIdeasDetails: fc.nonEmptyString() }),
      fc.orcidId(),
      fc.preprintTitle(),
      fc.supportedLocale(),
      fc.publicPersona(),
      fc.pseudonymPersona(),
    ],
    ([form, orcidId, preprint, locale, publicPersona, pseudonymPersona]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          LanguageDetection.LanguageDetection | Locale | Prereviewers.Prereviewers
        >()

        const actual = yield* Effect.promise(_.completedFormToNewPrereview({ form, orcidId, preprint })({ runtime }))

        expect(actual).toStrictEqual(
          expect.objectContaining({
            right: expect.objectContaining({
              useOfAi: { _tag: 'Yes', comment: Option.some(form.generativeAiIdeasDetails) },
            }),
          }),
        )
      }).pipe(
        Effect.provide([
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
        ]),
      ),
  )
})
