import { Effect } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { PreprintReviews } from '../../PreprintReviews/index.ts'
import { OrcidRecordPrereviewId } from './ListOrcidRecordPrereviewIds.ts'
import { DatasetPrereviewForAnOrcidRecord, PreprintPrereviewForAnOrcidRecord } from './Types.ts'

export const Enrich = Effect.fn('Prereviews.getPrereviewsForAnOrcidRecord.Enrich')(function* (
  prereviewIds: ReadonlyArray<OrcidRecordPrereviewId>,
) {
  return yield* Effect.forEach(
    prereviewIds,
    OrcidRecordPrereviewId.$match({
      PreprintReview: ({ id }) => getPreprintPrereview(id),
      DatasetReview: ({ id }) => getDatasetPrereview(id),
    }),
    { concurrency: 'unbounded' },
  )
})

const getPreprintPrereview = (id: Uuid.Uuid | number) =>
  Effect.map(
    PreprintReviews.getPublishedPreprintReview(id),
    review =>
      new PreprintPrereviewForAnOrcidRecord({
        id,
        doi: review.doi,
        published:
          review.published instanceof Temporal.Instant
            ? review.published.toZonedDateTimeISO('UTC').toPlainDate()
            : review.published,
        preprint: review.preprint,
      }),
  )

const getDatasetPrereview = (id: Uuid.Uuid) =>
  Effect.map(
    DatasetReviewQueries.getPublishedDatasetReview(id),
    review =>
      new DatasetPrereviewForAnOrcidRecord({
        id,
        doi: review.doi,
        published: review.published,
        dataset: review.dataset,
      }),
  )
