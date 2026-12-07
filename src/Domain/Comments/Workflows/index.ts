import { Layer, pipe, Schedule, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { Uuid } from '../../../types/index.ts'
import * as Errors from '../Errors.ts'
import { CheckIfUserHasAVerifiedEmailAddress as executeCheckIfUserHasAVerifiedEmailAddress } from './CheckIfUserHasAVerifiedEmailAddress.ts'
import * as PublishCommentRecord from './PublishCommentRecord/index.ts'
import { WithdrawOnZenodo } from './WithdrawCommentOnZenodo.ts'

export { PublishCommentRecord } from './PublishCommentRecord/index.ts'

export const CheckIfUserHasAVerifiedEmailAddress = Workflow.make('CheckIfUserHasAVerifiedEmailAddress', {
  error: Errors.UnableToCheckForAVerifiedEmailAddress,
  payload: {
    commentId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('commentId'),
})

export const WithdrawCommentOnZenodo = Workflow.make('WithdrawCommentOnZenodo', {
  error: Errors.UnableToWithdrawCommentOnZenodo,
  payload: {
    commentId: Uuid.UuidSchema,
  },
  idempotencyKey: Struct.get('commentId'),
})

export const workflowsLayer = Layer.mergeAll(
  PublishCommentRecord.layer,
  CheckIfUserHasAVerifiedEmailAddress.toLayer(({ commentId }) =>
    pipe(
      Activity.make({
        name: CheckIfUserHasAVerifiedEmailAddress._tag,
        error: CheckIfUserHasAVerifiedEmailAddress.errorSchema,
        execute: executeCheckIfUserHasAVerifiedEmailAddress(commentId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    ),
  ),
  WithdrawCommentOnZenodo.toLayer(({ commentId }) =>
    pipe(
      Activity.make({
        name: 'WithdrawOnZenodo',
        error: WithdrawCommentOnZenodo.errorSchema,
        execute: WithdrawOnZenodo(commentId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    ),
  ),
)
