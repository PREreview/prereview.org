import { Array, Effect, Layer, Option, Struct } from 'effect'
import * as _ from '../../../../../src/Domain/AuthorInvites/Workflows/SetAuthorsOnZenodoRecord/SetAuthorsOnZenodoRecord.ts'
import * as DatasetReviews from '../../../../../src/Domain/DatasetReviews/index.ts'
import * as PreprintReviews from '../../../../../src/Domain/PreprintReviews/index.ts'
import * as Prereviews from '../../../../../src/Domain/Prereviews/index.ts'
import { ZenodoRecords } from '../../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../../fc.ts'
import { describe, expect, it, vi } from '../../../../vitest.ts'

const publishedDatasetReview = () =>
  fc.tuple(fc.publishedDatasetReview(), fc.persona(), fc.array(fc.persona()), fc.integer({ min: 0 }), fc.dataset()).map(
    ([review, author, otherAuthors, anonymousAuthors, dataset]) =>
      new DatasetReviews.PublishedDatasetReview({
        ...Struct.omit(review, ['author', 'otherAuthors', 'anonymousAuthors', 'clubId', 'dataset']),
        author,
        otherAuthors,
        anonymousAuthors,
        club: Option.none(),
        dataset,
      }),
  )

describe('SetAuthorsOnZenodoRecord', () => {
  it.effect.prop(
    'for a preprint review with a UUID',
    [fc.uuid(), fc.publishedPreprintReview(), fc.integer({ min: 1 })],
    ([reviewId, review, recordId]) =>
      Effect.gen(function* () {
        const setAuthorsOnRecord = vi.fn<typeof ZenodoRecords.ZenodoRecords.Service.setAuthorsOnRecord>(
          () => Effect.void,
        )

        yield* _.SetAuthorsOnZenodoRecord(reviewId).pipe(
          Effect.provide(Layer.mock(ZenodoRecords.ZenodoRecords, { setAuthorsOnRecord })),
        )

        expect(setAuthorsOnRecord).toHaveBeenCalledWith(recordId, {
          named: review.authors.named,
          anonymous: review.authors.anonymous,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: () => Effect.succeed(review),
            getZenodoRecordIdForAPreprintReview: () => Effect.succeed(recordId),
          }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
        ]),
      ),
  )

  it.effect.prop(
    'for a dataset review',
    [fc.uuid(), publishedDatasetReview(), fc.integer({ min: 1 })],
    ([reviewId, review, recordId]) =>
      Effect.gen(function* () {
        const setAuthorsOnRecord = vi.fn<typeof ZenodoRecords.ZenodoRecords.Service.setAuthorsOnRecord>(
          () => Effect.void,
        )

        yield* _.SetAuthorsOnZenodoRecord(reviewId).pipe(
          Effect.provide(Layer.mock(ZenodoRecords.ZenodoRecords, { setAuthorsOnRecord })),
        )

        expect(setAuthorsOnRecord).toHaveBeenCalledWith(recordId, {
          named: Array.prepend(review.otherAuthors, review.author),
          anonymous: review.anonymousAuthors,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'DatasetReview', id: reviewId }),
          }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {
            getPublishedDatasetReview: () => Effect.succeed(review),
            getZenodoRecordId: () => Effect.succeed(recordId),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'leaves a preprint review with a number to the legacy workflow',
    [fc.integer({ min: 1 })],
    ([reviewId]) =>
      Effect.gen(function* () {
        yield* _.SetAuthorsOnZenodoRecord(reviewId)
      }).pipe(
        Effect.provide([
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(ZenodoRecords.ZenodoRecords, {}),
        ]),
      ),
  )

  it.effect.prop(
    "fails when the record can't be updated",
    [fc.uuid(), fc.publishedPreprintReview(), fc.integer({ min: 1 })],
    ([reviewId, review, recordId]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.SetAuthorsOnZenodoRecord(reviewId))

        expect(actual).toBeInstanceOf(_.FailedToSetAuthorsOnZenodoRecord)
      }).pipe(
        Effect.provide([
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
          Layer.mock(PreprintReviews.PreprintReviews, {
            getPublishedPreprintReview: () => Effect.succeed(review),
            getZenodoRecordIdForAPreprintReview: () => Effect.succeed(recordId),
          }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(ZenodoRecords.ZenodoRecords, {
            setAuthorsOnRecord: () => new ZenodoRecords.FailedToSetAuthorsOnRecord({}),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "fails when the review can't be found",
    [fc.uuid(), fc.constantFrom(new Prereviews.PrereviewIsNotFound(), new Prereviews.PrereviewIsUnavailable({}))],
    ([reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.SetAuthorsOnZenodoRecord(reviewId))

        expect(actual).toStrictEqual(new _.FailedToSetAuthorsOnZenodoRecord({ cause: error }))
      }).pipe(
        Effect.provide([
          Layer.mock(Prereviews.Prereviews, { getPrereviewType: () => error }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(ZenodoRecords.ZenodoRecords, {}),
        ]),
      ),
  )
})
