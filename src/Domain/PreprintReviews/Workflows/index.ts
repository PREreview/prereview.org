import { flow, Layer, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { UuidSchema } from '../../../types/Uuid.ts'
import * as Errors from '../Errors.ts'
import { NotifyCommunitySlack as executeNotifyCommunitySlackOfPreprintReview } from './NotifyCommunitySlack.ts'
import { NotifyPreprintServer as executeNotifyPreprintServerOfReview } from './NotifyPreprintServer.ts'
import { NotifyReviewRequestersOfReview as executeNotifyReviewRequestersOfReview } from './NotifyReviewRequestersOfReview.ts'
import * as PublishPreprintReview from './PublishPreprintReview/index.ts'
import { WithdrawOnZenodo } from './WithdrawPreprintReviewOnZenodo.ts'

export { PublishPreprintReview } from './PublishPreprintReview/index.ts'

export const NotifyCommunitySlackOfPreprintReview = Workflow.make('NotifyCommunitySlackOfPreprintReview', {
  error: Errors.FailedToNotifyCommunitySlack,
  payload: {
    reviewId: Schema.Union([UuidSchema, Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const NotifyPreprintServerOfReview = Workflow.make('NotifyPreprintServerOfReview', {
  error: Errors.FailedToNotifyPreprintServer,
  payload: {
    reviewId: Schema.Union([UuidSchema, Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const NotifyReviewRequestersOfReview = Workflow.make('NotifyReviewRequestersOfReview', {
  error: Errors.FailedToNotifyReviewRequesters,
  payload: {
    reviewId: Schema.Union([UuidSchema, Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const WithdrawPreprintReviewOnZenodo = Workflow.make('WithdrawPreprintReviewOnZenodo', {
  error: Errors.FailedToWithdrawPreprintReviewOnZenodo,
  payload: {
    preprintReviewId: Schema.Union([UuidSchema, Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]),
  },
  idempotencyKey: flow(Struct.get('preprintReviewId'), String),
})

export const workflowsLayer = Layer.mergeAll(
  PublishPreprintReview.layer,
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
  WithdrawPreprintReviewOnZenodo.toLayer(({ preprintReviewId }) =>
    pipe(
      Activity.make({
        name: 'WithdrawOnZenodo',
        error: WithdrawPreprintReviewOnZenodo.errorSchema,
        execute: WithdrawOnZenodo(preprintReviewId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    ),
  ),
)
