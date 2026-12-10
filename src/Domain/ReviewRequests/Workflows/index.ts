import { Effect, Layer, Match, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'
import { ReviewRequests } from '../ReviewRequests.ts'
import { AcknowledgeReviewRequest as executeAcknowledgeReviewRequest } from './AcknowledgeReviewRequest.ts'
import { CategorizeReviewRequest, layer as categorizeReviewRequestLayer } from './CategorizeReviewRequest/index.ts'
import { NotifyCommunitySlack as executeNotifyCommunitySlackOfReviewRequest } from './NotifyCommunitySlack.ts'
import { ProcessReceivedReviewRequest as executeProcessReceivedReviewRequest } from './ProcessReceivedReviewRequest.ts'

export const AcknowledgeReviewRequest = Workflow.make('AcknowledgeReviewRequest', {
  error: Errors.FailedToAcknowledgeReviewRequest,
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

export { CategorizeReviewRequest }

export const workflowsLayer = Layer.mergeAll(
  categorizeReviewRequestLayer,
  AcknowledgeReviewRequest.toLayer(({ reviewRequestId }) =>
    Activity.make({
      name: AcknowledgeReviewRequest._tag,
      error: AcknowledgeReviewRequest.errorSchema,
      execute: executeAcknowledgeReviewRequest(reviewRequestId),
    }),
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
          Errors.WorkIsNotFound,
        ]),
        execute: executeProcessReceivedReviewRequest(reviewRequestId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
      Effect.catchTag(
        ['PreprintIsNotFound', 'WorkIsNotFound'],
        Effect.fnUntraced(function* (error) {
          const rejectedAt = yield* Temporal.currentInstant

          yield* pipe(
            ReviewRequests.rejectReviewRequest({
              rejectedAt,
              reviewRequestId,
              reason: Match.valueTags(error, {
                PreprintIsNotFound: () => 'unknown-work' as const,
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
