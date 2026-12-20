import { Effect, Layer, Option, Struct } from 'effect'
import * as DatasetReviews from '../../../../src/Domain/DatasetReviews/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewsForAnOrcidRecord/Enrich.ts'
import { OrcidRecordPrereviewId } from '../../../../src/Domain/Prereviews/GetPrereviewsForAnOrcidRecord/ListOrcidRecordPrereviewIds.ts'
import {
  DatasetPrereviewForAnOrcidRecord,
  PreprintPrereviewForAnOrcidRecord,
} from '../../../../src/Domain/Prereviews/GetPrereviewsForAnOrcidRecord/Types.ts'
import { Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const datasetReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const publishedDatasetReview = fc.tuple(fc.publishedDatasetReview(), fc.dataset(), fc.publicPersona()).map(
  ([review, dataset, author]) =>
    new DatasetReviews.PublishedDatasetReview({
      ...Struct.omit(review, ['author', 'otherAuthors', 'anonymousAuthors', 'clubId', 'dataset']),
      id: datasetReviewId,
      author,
      otherAuthors: [],
      anonymousAuthors: 0,
      club: Option.none(),
      dataset,
    }),
)

describe('Enrich', () => {
  it.effect.prop('with a preprint review', [fc.publishedPreprintReview()], ([review]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich([OrcidRecordPrereviewId.PreprintReview({ id: 1234 })])

      expect(actual).toStrictEqual([
        new PreprintPrereviewForAnOrcidRecord({
          id: 1234,
          doi: review.doi,
          published:
            review.published instanceof Temporal.Instant
              ? review.published.toZonedDateTimeISO('UTC').toPlainDate()
              : review.published,
          preprint: review.preprint,
        }),
      ])
    }).pipe(
      Effect.provide([
        Layer.mock(PreprintReviews.PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(review) }),
        Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
      ]),
    ),
  )

  it.effect.prop('with a dataset review', [publishedDatasetReview], ([review]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich([OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId })])

      expect(actual).toStrictEqual([
        new DatasetPrereviewForAnOrcidRecord({
          id: datasetReviewId,
          doi: review.doi,
          published: review.published,
          dataset: review.dataset,
        }),
      ])
    }).pipe(
      Effect.provide([
        Layer.mock(PreprintReviews.PreprintReviews, {}),
        Layer.mock(DatasetReviews.DatasetReviewQueries, { getPublishedDatasetReview: () => Effect.succeed(review) }),
      ]),
    ),
  )
})
