import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import * as TE from 'fp-ts/lib/TaskEither.js'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import { EffectToFpts } from '../../../src/RefactoringUtilities/index.ts'
import { writeReviewMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import type { PopFromSessionEnv } from '../../../src/WebApp/session.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { PublishedReviewC } from '../../../src/WebApp/write-review/published-review.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { describe, expect, it, vi } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewPublished', () => {
  it.effect.prop(
    'when the form is complete',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.origin(),
      fc.record({
        doi: fc.doi(),
        moreAuthors: fc.constantFrom('yes', 'no', 'yes-private'),
        otherAuthors: fc.integer({ min: 0 }),
        persona: fc.constantFrom('public', 'pseudonym'),
        id: fc.integer(),
      }),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([preprintId, preprintTitle, publicUrl, publishedReview, user, locale]) =>
      Effect.gen(function* () {
        const popFromSession = vi.fn<PopFromSessionEnv['popFromSession']>(() =>
          TE.of(PublishedReviewC.encode(publishedReview)),
        )

        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user })({ popFromSession, publicUrl, runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.OK,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
        expect(popFromSession).toHaveBeenCalledWith('published-review')
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }))),
  )

  it.effect.prop(
    'when there is no published review',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.either(fc.constant('unavailable'), fc.json()),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([preprintId, preprintTitle, publishedReview, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user })({
            popFromSession: () => TE.fromEither(EffectToFpts.either(publishedReview)),
            publicUrl: new URL('http://example.com'),
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }))),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.user(), fc.supportedLocale()],
    ([preprintId, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user })({
            popFromSession: shouldNotBeCalled,
            publicUrl: new URL('http://example.com'),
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
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsUnavailable({}) }))),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [fc.withdrawnPreprintTitle(), fc.indeterminatePreprintId(), fc.user(), fc.supportedLocale()],
    ([withdrawnPreprint, preprintId, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user })({
            popFromSession: shouldNotBeCalled,
            publicUrl: new URL('http://example.com'),
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(withdrawnPreprint) }))),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.user(), fc.supportedLocale()],
    ([preprintId, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user })({
            popFromSession: shouldNotBeCalled,
            publicUrl: new URL('http://example.com'),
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
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsNotFound({}) }))),
  )

  it.effect.prop(
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.supportedLocale()],
    ([preprintId, preprintTitle, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewPublished({ id: preprintId, locale, user: undefined })({
            popFromSession: shouldNotBeCalled,
            publicUrl: new URL('http://example.com'),
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(Effect.provide(Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }))),
  )
})
