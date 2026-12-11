import { Effect, Layer, Option } from 'effect'
import { format } from 'fp-ts-routing'
import { FormC, formKey, FormStore } from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { writeReviewAddAuthorsMatch, writeReviewMatch, writeReviewRemoveAuthorMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it, vi } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewRemoveAuthor', () => {
  describe('when the form is submitted', () => {
    it.effect.prop(
      'when the answer is yes',
      [
        fc.indeterminatePreprintId(),
        fc.preprintTitle(),
        fc.record({ removeAuthor: fc.constant('yes') }),
        fc.user(),
        fc.supportedLocale(),
        fc
          .form({ moreAuthors: fc.constant('yes'), otherAuthors: fc.otherAuthors({ minLength: 1 }) })
          .chain(form => fc.tuple(fc.constant(form), fc.integer({ min: 1, max: form.otherAuthors?.length }))),
      ],
      ([id, preprintTitle, body, user, locale, [newReview, number]]) =>
        Effect.gen(function* () {
          const formStore = yield* FormStore.Store
          yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

          const runtime = yield* Effect.context<FormStore.Store | Preprints>()

          const actual = yield* Effect.promise(
            _.writeReviewRemoveAuthor({ body, id, locale, method: 'POST', number, user })({ runtime }),
          )

          const otherAuthors = [...(newReview.otherAuthors ?? [])]
          otherAuthors.splice(number - 1, 1)

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(writeReviewAddAuthorsMatch.formatter, { id: preprintTitle.id }),
          })
          expect(
            yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
          ).toMatchObject({
            otherAuthors,
          })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            FormStore.layerInMemory,
          ]),
        ),
    )

    it.effect.prop(
      'when the answer is no',
      [
        fc.indeterminatePreprintId(),
        fc.preprintTitle(),
        fc.record({ removeAuthor: fc.constant('no') }),
        fc.user(),
        fc.supportedLocale(),
        fc
          .form({ moreAuthors: fc.constant('yes'), otherAuthors: fc.otherAuthors({ minLength: 1 }) })
          .chain(form => fc.tuple(fc.constant(form), fc.integer({ min: 1, max: form.otherAuthors?.length }))),
      ],
      ([id, preprintTitle, body, user, locale, [newReview, number]]) =>
        Effect.gen(function* () {
          const formStore = yield* FormStore.Store
          yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

          const runtime = yield* Effect.context<FormStore.Store | Preprints>()

          const actual = yield* Effect.promise(
            _.writeReviewRemoveAuthor({ body, id, locale, method: 'POST', number, user })({ runtime }),
          )

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(writeReviewAddAuthorsMatch.formatter, { id: preprintTitle.id }),
          })
          expect(
            yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
          ).toStrictEqual(FormC.encode(newReview))
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
            FormStore.layerInMemory,
          ]),
        ),
    )

    it.effect.prop(
      'when the form is invalid',
      [
        fc.indeterminatePreprintId(),
        fc.preprintTitle(),
        fc.anything(),
        fc.user(),
        fc.supportedLocale(),
        fc
          .form({ moreAuthors: fc.constant('yes'), otherAuthors: fc.otherAuthors({ minLength: 1 }) })
          .chain(form => fc.tuple(fc.constant(form), fc.integer({ min: 1, max: form.otherAuthors?.length }))),
      ],
      ([id, preprintTitle, body, user, locale, [newReview, number]]) =>
        Effect.gen(function* () {
          const formStore = yield* FormStore.Store
          yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

          const runtime = yield* Effect.context<FormStore.Store | Preprints>()

          const actual = yield* Effect.promise(
            _.writeReviewRemoveAuthor({ body, id, locale, method: 'POST', number, user })({ runtime }),
          )

          expect(actual).toStrictEqual({
            _tag: 'StreamlinePageResponse',
            canonical: format(writeReviewRemoveAuthorMatch.formatter, { id: preprintTitle.id, number }),
            status: StatusCodes.BadRequest,
            title: expect.anything(),
            nav: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'form',
            js: ['error-summary.js'],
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
    'when the form needs submitting',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.string().filter(method => method !== 'POST'),
      fc.user(),
      fc.supportedLocale(),
      fc
        .form({ moreAuthors: fc.constant('yes'), otherAuthors: fc.otherAuthors({ minLength: 1 }) })
        .chain(form => fc.tuple(fc.constant(form), fc.integer({ min: 1, max: form.otherAuthors?.length }))),
    ],
    ([id, preprintTitle, body, method, user, locale, [newReview, number]]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: format(writeReviewRemoveAuthorMatch.formatter, { id: preprintTitle.id, number }),
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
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
    "when the number doesn't match",
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
      fc
        .form({ moreAuthors: fc.constant('yes') })
        .chain(form =>
          fc.tuple(
            fc.constant(form),
            form.otherAuthors
              ? fc.oneof(fc.integer({ max: 0 }), fc.integer({ min: form.otherAuthors.length + 1 }))
              : fc.integer(),
          ),
        ),
    ],
    ([id, preprintTitle, body, method, user, locale, [newReview, number]]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewAddAuthorsMatch.formatter, { id: preprintTitle.id }),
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
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.string(),
      fc.integer(),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([id, preprintTitle, body, method, number, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({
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
      fc.anything(),
      fc.string(),
      fc.integer(),
      fc.user(),
      fc.supportedLocale(),
      fc.form({ moreAuthors: fc.constantFrom('yes-private', 'no') }),
    ],
    ([id, preprintTitle, body, method, number, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({ runtime }),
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
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.integer(), fc.user(), fc.supportedLocale()],
    ([id, body, method, number, user, locale]) =>
      Effect.gen(function* () {
        const getPreprintTitle = vi.fn<(typeof Preprints.Service)['getPreprintTitle']>(
          () => new PreprintIsUnavailable({}),
        )

        const runtime = yield* Effect.provide(
          Effect.context<FormStore.Store | Preprints>(),
          Layer.mock(Preprints, { getPreprintTitle }),
        )

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({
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
        expect(getPreprintTitle).toHaveBeenCalledWith(id)
      }).pipe(Effect.provide(FormStore.layerInMemory)),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [
      fc.withdrawnPreprintTitle(),
      fc.indeterminatePreprintId(),
      fc.anything(),
      fc.string(),
      fc.integer(),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([withdrawnPreprint, id, body, method, number, user, locale]) =>
      Effect.gen(function* () {
        const getPreprintTitle = vi.fn<(typeof Preprints.Service)['getPreprintTitle']>(() =>
          Effect.succeed(withdrawnPreprint),
        )

        const runtime = yield* Effect.provide(
          Effect.context<FormStore.Store | Preprints>(),
          Layer.mock(Preprints, { getPreprintTitle }),
        )

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
        expect(getPreprintTitle).toHaveBeenCalledWith(id)
      }).pipe(Effect.provide(FormStore.layerInMemory)),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.integer(), fc.user(), fc.supportedLocale()],
    ([id, body, method, number, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number, user })({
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
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.anything(), fc.string(), fc.integer(), fc.supportedLocale()],
    ([id, preprintTitle, body, method, number, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewRemoveAuthor({ body, id, locale, method, number })({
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
