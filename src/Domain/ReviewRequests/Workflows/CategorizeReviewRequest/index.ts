import { Effect, Inspectable, pipe, Schedule, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Temporal, Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { ReviewRequests } from '../../ReviewRequests.ts'
import { CategorizeReviewRequest as executeCategorizeReviewRequest } from './CategorizeReviewRequest.ts'

export const CategorizeReviewRequest = Workflow.make('CategorizeReviewRequest', {
  error: Errors.FailedToCategorizeReviewRequest,
  payload: {
    reviewRequestId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('reviewRequestId'),
})

export const layer = CategorizeReviewRequest.toLayer(({ reviewRequestId }) =>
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
          ReviewRequests.recordFailureToCategorizeReviewRequest({ failedAt, failureMessage, reviewRequestId }),
          Effect.ignore({ log: true }),
        )
      }),
    ),
  ),
)
