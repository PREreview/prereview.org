import { Effect, Layer, Option, Tuple } from 'effect'
import { format } from 'fp-ts-routing'
import { CompletedFormC, FormC, formKey, FormStore } from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { writeReviewMatch, writeReviewReviewTypeMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewMethodsAppropriate', () => {
  it.effect.prop(
    'when the form is completed',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc
        .tuple(fc.methodsAppropriate(), fc.methodsAppropriateDetails())
        .map(([methodsAppropriate, methodsAppropriateDetails]) =>
          Tuple.make(methodsAppropriate, methodsAppropriateDetails, {
            methodsAppropriate,
            methodsAppropriateInappropriateDetails: methodsAppropriateDetails.inappropriate,
            methodsAppropriateSomewhatInappropriateDetails: methodsAppropriateDetails['somewhat-inappropriate'],
            methodsAppropriateAdequateDetails: methodsAppropriateDetails.adequate,
            methodsAppropriateMostlyAppropriateDetails: methodsAppropriateDetails['mostly-appropriate'],
            methodsAppropriateHighlyAppropriateDetails: methodsAppropriateDetails['highly-appropriate'],
          }),
        ),
      fc.user(),
      fc.supportedLocale(),
      fc.completedQuestionsForm(),
    ],
    ([preprintId, preprintTitle, [methodsAppropriate, methodsAppropriateDetails, body], user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method: 'POST', id: preprintId, user })({
            runtime,
          }),
        )

        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toMatchObject({
          methodsAppropriate,
          methodsAppropriateDetails,
        })
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprintTitle.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the form is incomplete',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc
        .tuple(fc.methodsAppropriate(), fc.methodsAppropriateDetails())
        .map(([methodsAppropriate, methodsAppropriateDetails]) =>
          Tuple.make(methodsAppropriate, methodsAppropriateDetails, {
            methodsAppropriate,
            methodsAppropriateInappropriateDetails: methodsAppropriateDetails.inappropriate,
            methodsAppropriateSomewhatInappropriateDetails: methodsAppropriateDetails['somewhat-inappropriate'],
            methodsAppropriateAdequateDetails: methodsAppropriateDetails.adequate,
            methodsAppropriateMostlyAppropriateDetails: methodsAppropriateDetails['mostly-appropriate'],
            methodsAppropriateHighlyAppropriateDetails: methodsAppropriateDetails['highly-appropriate'],
          }),
        ),
      fc.user(),
      fc.supportedLocale(),
      fc.incompleteQuestionsForm(),
    ],
    ([preprintId, preprintTitle, [methodsAppropriate, methodsAppropriateDetails, body], user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method: 'POST', id: preprintId, user })({
            runtime,
          }),
        )

        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toMatchObject({
          methodsAppropriate,
          methodsAppropriateDetails,
        })
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprintTitle.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when there is no form',
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, preprintTitle, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user })({
            runtime,
          }),
        )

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
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsUnavailable({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [
      fc.withdrawnPreprintTitle(),
      fc.indeterminatePreprintId(),
      fc.anything(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([withdrawnPreprint, preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(withdrawnPreprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user })({
            runtime,
          }),
        )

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
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsNotFound({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'without saying if the methods are appropriate',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.record({ methodsAppropriate: fc.lorem() }, { requiredKeys: [] }),
      fc.user(),
      fc.supportedLocale(),
      fc.questionsForm(),
    ],
    ([preprintId, preprintTitle, body, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method: 'POST', id: preprintId, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.BadRequest,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['conditional-inputs.js', 'error-summary.js'],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when you haven't said you want to answer questions",
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
      fc.oneof(fc.freeformForm(), fc.constant({})),
    ],
    ([preprintId, preprintTitle, body, method, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewReviewTypeMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.anything(), fc.string(), fc.supportedLocale()],
    ([preprintId, preprintTitle, body, method, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewMethodsAppropriate({ body, locale, method, id: preprintId, user: undefined })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )
})
