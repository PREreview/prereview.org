import { Effect, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { DoiSchema } from '../../../../types/Doi.ts'
import { Temporal, Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { CreateRecordOnZenodo } from './CreateRecordOnZenodo.ts'
import { PublishRecordOnZenodo } from './PublishRecordOnZenodo.ts'
import { RecordAssignedDoi } from './RecordAssignedDoi.ts'
import { RecordPublication } from './RecordPublication.ts'

export const PublishCommentRecord = Workflow.make('PublishCommentRecord', {
  error: Errors.UnableToPublishComment,
  payload: {
    commentId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('commentId'),
})

export const layer = PublishCommentRecord.toLayer(({ commentId }) =>
  Effect.gen(function* () {
    const { recordId, doi } = yield* pipe(
      Activity.make({
        name: 'CreateRecordOnZenodo',
        success: Schema.Struct({ recordId: Schema.Int, doi: DoiSchema }),
        error: PublishCommentRecord.errorSchema,
        execute: CreateRecordOnZenodo(commentId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    )

    yield* pipe(
      Activity.make({
        name: 'RecordAssignedDoi',
        error: PublishCommentRecord.errorSchema,
        execute: RecordAssignedDoi(commentId, doi, recordId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    )

    const publishedAt = yield* pipe(
      Activity.make({
        name: 'PublishRecordOnZenodo',
        success: Temporal.InstantSchema,
        error: PublishCommentRecord.errorSchema,
        execute: PublishRecordOnZenodo(recordId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    )

    yield* pipe(
      Activity.make({
        name: 'RecordPublication',
        error: PublishCommentRecord.errorSchema,
        execute: RecordPublication(commentId, publishedAt),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    )
  }),
)
