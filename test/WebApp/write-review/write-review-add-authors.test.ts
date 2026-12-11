import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import { CompletedFormC, FormC, formKey, FormStore } from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { writeReviewAddAuthorMatch, writeReviewMatch, writeReviewPublishMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it, vi } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewAddAuthors', () => {
  describe("when there aren't more authors to add", () => {
    it.effect.prop(
      'when the form is completed',
      [
        fc.indeterminatePreprintId(),
        fc.preprintTitle(),
        fc.user(),
        fc.supportedLocale(),
        fc.completedForm({ moreAuthors: fc.constant('yes'), otherAuthors: fc.otherAuthors({ minLength: 1 }) }),
      ],
      ([preprintId, preprintTitle, user, locale, newReview]) =>
        Effect.gen(function* () {
          const formStore = yield* FormStore.Store
          yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

          const runtime = yield* Effect.context<FormStore.Store | Preprints>()

          const actual = yield* Effect.promise(
            _.writeReviewAddAuthors({
              id: preprintId,
              locale,
              method: 'POST',
              user,
            })({ runtime }),
          )

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(writeReviewPublishMatch.formatter, { id: preprintTitle.id }),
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
        fc.user(),
        fc.supportedLocale(),
        fc.incompleteForm({ moreAuthors: fc.constant('yes') }),
      ],
      ([preprintId, preprintTitle, user, locale, newReview]) =>
        Effect.gen(function* () {
          const formStore = yield* FormStore.Store
          yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

          const runtime = yield* Effect.context<FormStore.Store | Preprints>()

          const actual = yield* Effect.promise(
            _.writeReviewAddAuthors({
              id: preprintId,
              locale,
              method: 'POST',
              user,
            })({ runtime }),
          )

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
  })

  it.effect.prop(
    'when there are no authors',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
      fc.form({ moreAuthors: fc.constantFrom('yes'), otherAuthors: fc.constantFrom([], undefined) }),
    ],
    ([preprintId, preprintTitle, method, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewAddAuthorMatch.formatter, { id: preprintTitle.id }),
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
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, preprintTitle, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({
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
    'when there are no more authors',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
      fc.form({ moreAuthors: fc.constantFrom('yes-private', 'no') }),
    ],
    ([preprintId, preprintTitle, method, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({ runtime }),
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
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const getPreprintTitle = vi.fn<(typeof Preprints.Service)['getPreprintTitle']>(
          () => new PreprintIsUnavailable({}),
        )

        const runtime = yield* Effect.provide(
          Effect.context<FormStore.Store | Preprints>(),
          Layer.mock(Preprints, { getPreprintTitle }),
        )

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({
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
        expect(getPreprintTitle).toHaveBeenCalledWith(preprintId)
      }).pipe(Effect.provide(FormStore.layerInMemory)),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [fc.withdrawnPreprintTitle(), fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([withdrawnPreprint, preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const getPreprintTitle = vi.fn<(typeof Preprints.Service)['getPreprintTitle']>(() =>
          Effect.succeed(withdrawnPreprint),
        )

        const runtime = yield* Effect.provide(
          Effect.context<FormStore.Store | Preprints>(),
          Layer.mock(Preprints, { getPreprintTitle }),
        )

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
        expect(getPreprintTitle).toHaveBeenCalledWith(preprintId)
      }).pipe(Effect.provide(FormStore.layerInMemory)),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method, user })({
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
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.string(), fc.supportedLocale()],
    ([preprintId, preprintTitle, method, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewAddAuthors({ id: preprintId, locale, method })({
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
