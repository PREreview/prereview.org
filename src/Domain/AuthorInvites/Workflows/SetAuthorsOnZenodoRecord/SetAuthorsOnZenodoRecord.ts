import { Array, Effect, Match, Schema } from 'effect'
import { ZenodoRecords } from '../../../../ExternalInteractions/ZenodoRecords/index.ts'
import type { Uuid } from '../../../../types/Uuid.ts'
import { DatasetReviewQueries } from '../../../DatasetReviews/index.ts'
import { PreprintReviews } from '../../../PreprintReviews/index.ts'
import { Prereviews } from '../../../Prereviews/index.ts'

export class FailedToSetAuthorsOnZenodoRecord extends Schema.TaggedError<FailedToSetAuthorsOnZenodoRecord>()(
  'FailedToSetAuthorsOnZenodoRecord',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export const SetAuthorsOnZenodoRecord = Effect.fn('AuthorInvites.setAuthorsOnZenodoRecord')(
  function* (reviewId: Uuid | number) {
    const reviewType = yield* Prereviews.getPrereviewType(reviewId)

    yield* Match.valueTags(reviewType, {
      PreprintReview: ({ id }) => (typeof id === 'number' ? Effect.void : setForAPreprintReview(id)),
      DatasetReview: ({ id }) => setForADatasetReview(id),
    })
  },
  Effect.tapError(error =>
    Effect.logError("Failed to set the authors on a review's Zenodo record").pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new FailedToSetAuthorsOnZenodoRecord({ cause: error })),
)

const setForAPreprintReview = Effect.fnUntraced(function* (preprintReviewId: Uuid) {
  const { review, recordId } = yield* Effect.all(
    {
      review: PreprintReviews.getPublishedPreprintReview(preprintReviewId),
      recordId: PreprintReviews.getZenodoRecordIdForAPreprintReview(preprintReviewId),
    },
    { concurrency: 'unbounded' },
  )

  yield* ZenodoRecords.setAuthorsOnRecord(recordId, {
    named: review.authors.named,
    anonymous: review.authors.anonymous,
  })
})

const setForADatasetReview = Effect.fnUntraced(function* (datasetReviewId: Uuid) {
  const { review, recordId } = yield* Effect.all(
    {
      review: DatasetReviewQueries.getPublishedDatasetReview(datasetReviewId),
      recordId: DatasetReviewQueries.use(queries => queries.getZenodoRecordId(datasetReviewId)),
    },
    { concurrency: 'unbounded' },
  )

  yield* ZenodoRecords.setAuthorsOnRecord(recordId, {
    named: Array.prepend(review.otherAuthors, review.author),
    anonymous: review.anonymousAuthors,
  })
})
