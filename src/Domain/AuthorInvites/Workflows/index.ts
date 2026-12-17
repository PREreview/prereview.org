import { flow, Layer, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { OrcidIdSchema } from '../../../types/OrcidId.ts'
import { UuidSchema } from '../../../types/Uuid.ts'
import {
  AddAuthorToZenodoRecord as executeAddAuthorToZenodoRecord,
  FailedToAddAuthorToZenodoRecord,
} from './AddAuthorToZenodoRecord.ts'
import {
  SendAuthorInviteEmails as executeSendAuthorInviteEmails,
  FailedToSendAuthorInviteEmails,
} from './SendAuthorInviteEmails.ts'
import * as SetAuthorsOnZenodoRecord from './SetAuthorsOnZenodoRecord/index.ts'

export { SetAuthorsOnZenodoRecord } from './SetAuthorsOnZenodoRecord/index.ts'

export const SendAuthorInviteEmails = Workflow.make('SendAuthorInviteEmails', {
  error: FailedToSendAuthorInviteEmails,
  payload: {
    reviewId: UuidSchema,
  },
  idempotencyKey: flow(Struct.get('reviewId'), String),
})

export const AddAuthorToZenodoRecord = Workflow.make('AddAuthorToZenodoRecord', {
  error: FailedToAddAuthorToZenodoRecord,
  payload: {
    reviewId: Schema.Union([UuidSchema, Schema.Int]),
    orcidId: OrcidIdSchema,
  },
  idempotencyKey: ({ reviewId, orcidId }) => `${reviewId}/${orcidId}`,
})

export const workflowsLayer = Layer.mergeAll(
  SetAuthorsOnZenodoRecord.layer,
  AddAuthorToZenodoRecord.toLayer(payload =>
    pipe(
      Activity.make({
        name: AddAuthorToZenodoRecord._tag,
        error: AddAuthorToZenodoRecord.errorSchema,
        execute: executeAddAuthorToZenodoRecord(payload),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    ),
  ),
  SendAuthorInviteEmails.toLayer(({ reviewId }) =>
    Activity.make({
      name: SendAuthorInviteEmails._tag,
      error: SendAuthorInviteEmails.errorSchema,
      execute: executeSendAuthorInviteEmails(reviewId),
    }),
  ),
)
