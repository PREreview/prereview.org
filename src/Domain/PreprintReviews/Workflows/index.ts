import { Duration, Effect, flow, Layer, pipe, Schema, Struct } from 'effect'
import { Activity, DurableClock, Workflow } from 'effect/workflow'
import * as Errors from '../Errors.ts'
import { NotifyCommunitySlack as executeNotifyCommunitySlackOfPreprintReview } from './NotifyCommunitySlack.ts'
import { NotifyPreprintServer as executeNotifyPreprintServerOfReview } from './NotifyPreprintServer.ts'
import { NotifyReviewRequestersOfReview as executeNotifyReviewRequestersOfReview } from './NotifyReviewRequestersOfReview.ts'
import { WithdrawOnZenodo } from './WithdrawPreprintReviewOnZenodo.ts'

export const NotifyCommunitySlackOfPreprintReview = Workflow.make('NotifyCommunitySlackOfPreprintReview', {
  error: Errors.FailedToNotifyCommunitySlack,
  payload: {
    reviewId: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const NotifyPreprintServerOfReview = Workflow.make('NotifyPreprintServerOfReview', {
  error: Errors.FailedToNotifyPreprintServer,
  payload: {
    reviewId: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const NotifyReviewRequestersOfReview = Workflow.make('NotifyReviewRequestersOfReview', {
  error: Errors.FailedToNotifyReviewRequesters,
  payload: {
    reviewId: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const WithdrawPreprintReviewOnZenodo = Workflow.make('WithdrawPreprintReviewOnZenodo', {
  error: Errors.FailedToWithdrawPreprintReviewOnZenodo,
  payload: {
    preprintReviewId: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  },
  idempotencyKey: flow(Struct.get('preprintReviewId'), String),
})

const retryWithBackoff =
  (executionId: string, name: string) =>
  <A, E, R>(activity: Effect.Effect<A, E, R>) =>
    pipe(
      Effect.gen(function* () {
        const currentAttempt = yield* Activity.CurrentAttempt

        if (currentAttempt === 1) {
          return
        }

        yield* DurableClock.sleep({
          name: `sleep-${executionId}-${name}-${currentAttempt}`,
          duration: Duration.min(
            Duration.times(Duration.minutes(10), Math.pow(2, currentAttempt - 2)),
            Duration.hours(12),
          ),
        })
      }),
      Effect.andThen(activity),
      Activity.retry({ times: 10 }),
    )

export const workflowsLayer = Layer.mergeAll(
  NotifyCommunitySlackOfPreprintReview.toLayer(({ reviewId }) =>
    Activity.make({
      name: NotifyCommunitySlackOfPreprintReview._tag,
      error: NotifyCommunitySlackOfPreprintReview.errorSchema,
      execute: executeNotifyCommunitySlackOfPreprintReview(reviewId),
    }),
  ),
  NotifyPreprintServerOfReview.toLayer(({ reviewId }) =>
    Activity.make({
      name: NotifyPreprintServerOfReview._tag,
      error: NotifyPreprintServerOfReview.errorSchema,
      execute: executeNotifyPreprintServerOfReview(reviewId),
    }),
  ),
  NotifyReviewRequestersOfReview.toLayer(({ reviewId }) =>
    Activity.make({
      name: NotifyReviewRequestersOfReview._tag,
      error: NotifyReviewRequestersOfReview.errorSchema,
      execute: executeNotifyReviewRequestersOfReview(reviewId),
    }),
  ),
  WithdrawPreprintReviewOnZenodo.toLayer(({ preprintReviewId }, executionId) =>
    pipe(
      Activity.make({
        name: 'WithdrawOnZenodo',
        error: WithdrawPreprintReviewOnZenodo.errorSchema,
        execute: WithdrawOnZenodo(preprintReviewId),
      }),
      retryWithBackoff(executionId, 'WithdrawOnZenodo'),
    ),
  ),
)
