import { Effect, Inspectable, Layer, Match, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import { AcknowledgeReviewRequest as executeAcknowledgeReviewRequest } from './AcknowledgeReviewRequest.ts'
import { CategorizeReviewRequest as executeCategorizeReviewRequest } from './CategorizeReviewRequest.ts'
import { NotifyCommunitySlack as executeNotifyCommunitySlackOfReviewRequest } from './NotifyCommunitySlack.ts'
import { ProcessReceivedReviewRequest as executeProcessReceivedReviewRequest } from './ProcessReceivedReviewRequest.ts'

export const AcknowledgeReviewRequest = Workflow.make('AcknowledgeReviewRequest', {
  error: Errors.FailedToAcknowledgeReviewRequest,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const CategorizeReviewRequest = Workflow.make('CategorizeReviewRequest', {
  error: Errors.FailedToCategorizeReviewRequest,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const NotifyCommunitySlackOfReviewRequest = Workflow.make('NotifyCommunitySlackOfReviewRequest', {
  error: Errors.FailedToNotifyCommunitySlack,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const ProcessReceivedReviewRequest = Workflow.make('ProcessReceivedReviewRequest', {
  error: Errors.FailedToProcessReceivedReviewRequest,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const workflowsLayer = Layer.mergeAll(
  AcknowledgeReviewRequest.toLayer(({ reviewRequestId }) =>
    Activity.make({
      name: AcknowledgeReviewRequest._tag,
      error: AcknowledgeReviewRequest.errorSchema,
      execute: executeAcknowledgeReviewRequest(reviewRequestId),
    }),
  ),
  CategorizeReviewRequest.toLayer(({ reviewRequestId }) =>
    pipe(
      Activity.make({
        name: CategorizeReviewRequest._tag,
        error: CategorizeReviewRequest.errorSchema,
        execute: executeCategorizeReviewRequest(reviewRequestId),
      }),
      Activity.retry({ times: 48, schedule: Schedule.spaced('1 hour') }),
      Effect.tapError(
        Effect.fnUntraced(function* (error) {
          const failedAt = yield* Temporal.currentInstant
          const failureMessage = Inspectable.toStringUnknown(error.cause)

          yield* pipe(
            Commands.recordFailureToCategorizeReviewRequest({ failedAt, failureMessage, reviewRequestId }),
            Effect.ignore({ log: true }),
          )
        }),
      ),
    ),
  ),
  NotifyCommunitySlackOfReviewRequest.toLayer(({ reviewRequestId }) =>
    Activity.make({
      name: NotifyCommunitySlackOfReviewRequest._tag,
      error: NotifyCommunitySlackOfReviewRequest.errorSchema,
      execute: executeNotifyCommunitySlackOfReviewRequest(reviewRequestId),
    }),
  ),
  ProcessReceivedReviewRequest.toLayer(({ reviewRequestId }) =>
    pipe(
      Activity.make({
        name: ProcessReceivedReviewRequest._tag,
        error: Schema.Union([
          ProcessReceivedReviewRequest.errorSchema,
          Preprints.PreprintIsNotFound,
          Datasets.DatasetIsNotFound,
          Errors.WorkIsNotFound,
        ]),
        execute: executeProcessReceivedReviewRequest(reviewRequestId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
      Effect.catchTag(
        ['PreprintIsNotFound', 'DatasetIsNotFound', 'WorkIsNotFound'],
        Effect.fnUntraced(function* (error) {
          const rejectedAt = yield* Temporal.currentInstant

          yield* pipe(
            Commands.rejectReviewRequest({
              rejectedAt,
              reviewRequestId,
              reason: Match.valueTags(error, {
                DatasetIsNotFound: () => 'unknown-dataset' as const,
                PreprintIsNotFound: () => 'unknown-preprint' as const,
                WorkIsNotFound: () => 'unknown-work' as const,
              }),
            }),
            Effect.ignore({ log: true }),
          )
        }),
      ),
    ),
  ),
)
