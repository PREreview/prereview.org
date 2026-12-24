import { Effect, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { ZenodoRecords } from '../../../../ExternalInteractions/index.ts'
import { DoiSchema } from '../../../../types/Doi.ts'
import { Temporal } from '../../../../types/index.ts'
import { UuidSchema } from '../../../../types/Uuid.ts'
import * as Errors from '../../Errors.ts'
import { PreprintReviews } from '../../PreprintReviews.ts'
import { CategorizePreprintReview } from './CategorizePreprintReview.ts'
import { CreateRecordOnZenodo } from './CreateRecordOnZenodo.ts'

export const PublishPreprintReview = Workflow.make('PublishPreprintReview', {
  error: Errors.FailedToPublishPreprintReview,
  payload: {
    preprintReviewId: UuidSchema,
  },
  idempotencyKey: Struct.get('preprintReviewId'),
}).annotate(Workflow.SuspendOnFailure, true)

// The author may be waiting, so start retrying quickly, then back off; about two and a half hours in all.
const retryPolicy = {
  times: 11,
  schedule: Schedule.min([Schedule.exponential('5 seconds'), Schedule.spaced('1 hour')]),
}

export const layer = PublishPreprintReview.toLayer(
  Effect.fn('PublishPreprintReview')(
    function* ({ preprintReviewId }) {
      yield* Effect.annotateLogsScoped({ preprintReviewId })

      yield* pipe(
        Activity.make({
          name: 'CategorizePreprintReview',
          error: Errors.FailedToCategorizePreprintReview,
          execute: CategorizePreprintReview(preprintReviewId),
        }),
        Activity.retry(retryPolicy),
      )

      const { recordId, doi } = yield* pipe(
        Activity.make({
          name: 'CreateRecordOnZenodo',
          error: Errors.FailedToCreateRecordOnZenodo,
          success: Schema.Struct({ recordId: Schema.Int, doi: DoiSchema }),
          execute: CreateRecordOnZenodo(preprintReviewId),
        }),
        Activity.retry(retryPolicy),
      )

      yield* PreprintReviews.markDoiAsAssigned({ doi, preprintReviewId })

      const publicationDate = yield* Temporal.currentInstant
      yield* PreprintReviews.markPreprintReviewAsPublished({ preprintReviewId, publicationDate })

      yield* pipe(
        Activity.make({
          name: 'PublishRecordOnZenodo',
          error: Schema.ErrorInstance(),
          execute: ZenodoRecords.publishRecordForPreprintReview(recordId),
        }),
        Activity.retry(retryPolicy),
      )

      yield* PreprintReviews.markRecordAsPublishedOnZenodo({ preprintReviewId })

      yield* PreprintReviews.markDoiAsActivated({ preprintReviewId })
    },
    Effect.tapError(error => Effect.logError('Failed to publish preprint review').pipe(Effect.annotateLogs({ error }))),
    Effect.mapError(error => new Errors.FailedToPublishPreprintReview({ cause: error })),
  ),
)
