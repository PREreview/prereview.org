import { Effect, Layer, Option } from 'effect'
import { format } from 'fp-ts-routing'
import { merge } from 'ts-deepmerge'
import { CompletedFormC, FormC, formKey, FormStore } from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { writeReviewMatch, writeReviewPublishMatch, writeReviewReviewTypeMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewReviewType', () => {
  it.effect.prop(
    'can view the form',
    [
      fc.indeterminatePreprintId(),
      fc.preprint(),
      fc.anything(),
      fc.string().filter(method => method !== 'POST'),
      fc.user(),
      fc.supportedLocale(),
      fc.option(fc.form(), { nil: undefined }),
    ],
    ([preprintId, preprint, body, method, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        if (newReview) {
          yield* formStore.set(formKey(user.orcid, preprint.id), FormC.encode(newReview))
        }

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: format(writeReviewReviewTypeMatch.formatter, { id: preprint.id }),
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the form is completed',
    [
      fc.indeterminatePreprintId(),
      fc.preprint(),
      fc.reviewType(),
      fc.user(),
      fc.supportedLocale(),
      fc
        .tuple(
          fc.completedFreeformForm().map(CompletedFormC.encode),
          fc.completedQuestionsForm().map(CompletedFormC.encode),
        )
        .map(parts => merge.withOptions({ mergeArrays: false }, ...parts)),
    ],
    ([preprintId, preprint, reviewType, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprint.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({
            id: preprintId,
            locale,
            user,
            body: { reviewType },
            method: 'POST',
          })({ runtime }),
        )

        expect(yield* Effect.map(formStore.get(formKey(user.orcid, preprint.id)), Option.getOrUndefined)).toMatchObject(
          {
            reviewType,
          },
        )
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewPublishMatch.formatter, { id: preprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the form is incomplete',
    [
      fc.indeterminatePreprintId(),
      fc.preprint(),
      fc.reviewType(),
      fc.user(),
      fc.supportedLocale(),
      fc.incompleteForm(),
    ],
    ([preprintId, preprint, reviewType, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprint.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({
            id: preprintId,
            locale,
            user,
            body: { reviewType },
            method: 'POST',
          })({ runtime }),
        )

        expect(yield* Effect.map(formStore.get(formKey(user.orcid, preprint.id)), Option.getOrUndefined)).toMatchObject(
          {
            reviewType,
          },
        )
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprint.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when there is no form',
    [fc.indeterminatePreprintId(), fc.preprint(), fc.reviewType(), fc.user(), fc.supportedLocale()],
    ([preprintId, preprint, reviewType, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({
            id: preprintId,
            locale,
            user,
            body: { reviewType },
            method: 'POST',
          })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprint.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'the user is an author',
    [
      fc.indeterminatePreprintId(),
      fc
        .user()
        .chain(user =>
          fc.tuple(
            fc.constant(user),
            fc.preprint({ authors: fc.tuple(fc.record({ name: fc.name(), orcid: fc.constant(user.orcid) })) }),
          ),
        ),
      fc.supportedLocale(),
      fc.anything(),
      fc.string(),
      fc.option(fc.form(), { nil: undefined }),
    ],
    ([preprintId, [user, preprint], locale, body, method, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        if (newReview) {
          yield* formStore.set(formKey(user.orcid, preprint.id), FormC.encode(newReview))
        }

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          canonical: format(writeReviewReviewTypeMatch.formatter, { id: preprint.id }),
          status: StatusCodes.Forbidden,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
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
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method })({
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
          Layer.mock(Preprints, { getPreprint: () => new PreprintIsUnavailable({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [
      fc.indeterminatePreprintId(),
      fc.withdrawnPreprint(),
      fc.anything(),
      fc.string(),
      fc.option(fc.user(), { nil: undefined }),
      fc.supportedLocale(),
    ],
    ([preprintId, preprint, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          canonical: format(writeReviewReviewTypeMatch.formatter, { id: preprint.id }),
          status: StatusCodes.Gone,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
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
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method })({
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
          Layer.mock(Preprints, { getPreprint: () => new PreprintIsNotFound({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'without saying how you would like to write your PREreview',
    [
      fc.indeterminatePreprintId(),
      fc.preprint(),
      fc.record({ reviewType: fc.lorem() }, { requiredKeys: [] }),
      fc.user(),
      fc.supportedLocale(),
      fc.form(),
    ],
    ([preprintId, preprint, body, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprint.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({ id: preprintId, locale, user, body, method: 'POST' })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          canonical: format(writeReviewReviewTypeMatch.formatter, { id: preprint.id }),
          status: StatusCodes.BadRequest,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['error-summary.js'],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprint(), fc.anything(), fc.string(), fc.supportedLocale()],
    ([preprintId, preprint, body, method, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewReviewType({ id: preprintId, locale, user: undefined, body, method })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'LogInResponse',
          location: format(writeReviewMatch.formatter, { id: preprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )
})
