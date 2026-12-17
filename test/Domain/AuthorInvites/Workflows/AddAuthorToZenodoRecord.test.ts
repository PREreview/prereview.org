import { Effect, Layer, pipe, Result } from 'effect'
import { PersonaHasNotBeenChosen } from '../../../../src/Domain/AuthorInvites/GetConfirmedPersonaChoice/Query.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import * as _ from '../../../../src/Domain/AuthorInvites/Workflows/AddAuthorToZenodoRecord.ts'
import * as DatasetReviews from '../../../../src/Domain/DatasetReviews/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import * as Prereviews from '../../../../src/Domain/Prereviews/index.ts'
import { ZenodoRecords } from '../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('AddAuthorToZenodoRecord', () => {
  it.effect.prop(
    'for a preprint review',
    [fc.oneof(fc.integer({ min: 1 }), fc.uuid()), fc.orcidId(), fc.integer({ min: 1 }), fc.publicPersona()],
    ([reviewId, orcidId, recordId, persona]) =>
      Effect.gen(function* () {
        const addAuthorToRecord = vi.fn<(typeof ZenodoRecords.ZenodoRecords.Service)['addAuthorToRecord']>(
          () => Effect.void,
        )
        const getZenodoRecordIdForAPreprintReview = vi.fn<
          (typeof PreprintReviews.PreprintReviews.Service)['getZenodoRecordIdForAPreprintReview']
        >(() => Effect.succeed(recordId))

        const actual = yield* pipe(
          _.AddAuthorToZenodoRecord({ reviewId, orcidId }),
          Effect.provide([
            Layer.mock(ZenodoRecords.ZenodoRecords, { addAuthorToRecord }),
            Layer.mock(PreprintReviews.PreprintReviews, { getZenodoRecordIdForAPreprintReview }),
          ]),
          Effect.result,
        )

        expect(actual).toStrictEqual(Result.void)
        expect(getZenodoRecordIdForAPreprintReview).toHaveBeenCalledWith(reviewId)
        expect(addAuthorToRecord).toHaveBeenCalledWith(recordId, persona)
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getConfirmedPersonaChoice: () => Effect.succeed('public') }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(Prereviewers.Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'for a dataset review',
    [fc.uuid(), fc.orcidId(), fc.integer({ min: 1 }), fc.pseudonymPersona()],
    ([reviewId, orcidId, recordId, persona]) =>
      Effect.gen(function* () {
        const addAuthorToRecord = vi.fn<(typeof ZenodoRecords.ZenodoRecords.Service)['addAuthorToRecord']>(
          () => Effect.void,
        )

        const actual = yield* pipe(
          _.AddAuthorToZenodoRecord({ reviewId, orcidId }),
          Effect.provide(Layer.mock(ZenodoRecords.ZenodoRecords, { addAuthorToRecord })),
          Effect.result,
        )

        expect(actual).toStrictEqual(Result.void)
        expect(addAuthorToRecord).toHaveBeenCalledWith(recordId, persona)
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getConfirmedPersonaChoice: () => Effect.succeed('pseudonym'),
          }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, { getZenodoRecordId: () => Effect.succeed(recordId) }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(Prereviewers.Prereviewers, { getPseudonymPersona: () => Effect.succeed(persona) }),
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'DatasetReview', id: reviewId }),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the type of review can't be found",
    [
      fc.oneof(fc.integer({ min: 1 }), fc.uuid()),
      fc.orcidId(),
      fc.constantFrom(new Prereviews.PrereviewIsNotFound(), new Prereviews.PrereviewIsUnavailable({})),
    ],
    ([reviewId, orcidId, error]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.result(_.AddAuthorToZenodoRecord({ reviewId, orcidId }))

        expect(actual).toStrictEqual(Result.fail(new _.FailedToAddAuthorToZenodoRecord({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getConfirmedPersonaChoice: () => Effect.succeed('public') }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Prereviews.Prereviews, { getPrereviewType: () => error }),
          Layer.mock(ZenodoRecords.ZenodoRecords, {}),
        ]),
      ),
  )

  it.effect.prop(
    'when no persona has been chosen',
    [fc.oneof(fc.integer({ min: 1 }), fc.uuid()), fc.orcidId()],
    ([reviewId, orcidId]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.result(_.AddAuthorToZenodoRecord({ reviewId, orcidId }))

        expect(actual).toStrictEqual(Result.fail(new _.FailedToAddAuthorToZenodoRecord({ cause: expect.anything() })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getConfirmedPersonaChoice: () => new PersonaHasNotBeenChosen() }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Prereviews.Prereviews, {}),
          Layer.mock(ZenodoRecords.ZenodoRecords, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the record can't be updated",
    [fc.integer({ min: 1 }), fc.orcidId(), fc.publicPersona()],
    ([reviewId, orcidId, persona]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.result(_.AddAuthorToZenodoRecord({ reviewId, orcidId }))

        expect(actual).toStrictEqual(Result.fail(new _.FailedToAddAuthorToZenodoRecord({ cause: expect.anything() })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getConfirmedPersonaChoice: () => Effect.succeed('public') }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getZenodoRecordIdForAPreprintReview: () => Effect.succeed(reviewId),
          }),
          Layer.mock(Prereviewers.Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
          Layer.mock(ZenodoRecords.ZenodoRecords, {
            addAuthorToRecord: () => new ZenodoRecords.FailedToAddAuthorToRecord({}),
          }),
        ]),
      ),
  )
})
