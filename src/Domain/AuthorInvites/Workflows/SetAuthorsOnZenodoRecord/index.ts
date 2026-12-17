import { Effect, Match, pipe, Schedule, Schema, Struct } from 'effect'
import { Activity, Workflow } from 'effect/workflow'
import { OrcidIdSchema } from '../../../../types/OrcidId.ts'
import { UuidSchema } from '../../../../types/Uuid.ts'
import {
  SetAuthorsOnZenodoRecord as executeSetAuthorsOnZenodoRecord,
  FailedToSetAuthorsOnZenodoRecord,
} from './SetAuthorsOnZenodoRecord.ts'

export { FailedToSetAuthorsOnZenodoRecord } from './SetAuthorsOnZenodoRecord.ts'

const Cause = Schema.TaggedUnion({
  InviteAccepted: { invitationId: UuidSchema },
  AuthorChoicesConfirmed: { orcidId: OrcidIdSchema },
})

export const SetAuthorsOnZenodoRecord = Workflow.make('SetAuthorsOnZenodoRecord', {
  error: FailedToSetAuthorsOnZenodoRecord,
  payload: {
    reviewId: Schema.Union([UuidSchema, Schema.Int]),
    cause: Cause,
  },
  idempotencyKey: ({ reviewId, cause }) =>
    `${reviewId}/${cause._tag}/${Match.valueTags(cause, { InviteAccepted: Struct.get('invitationId'), AuthorChoicesConfirmed: Struct.get('orcidId') })}`,
})

export const layer = SetAuthorsOnZenodoRecord.toLayer(
  Effect.fn('SetAuthorsOnZenodoRecord')(function* ({ reviewId }) {
    yield* Effect.annotateLogsScoped({ reviewId })

    yield* pipe(
      Activity.make({
        name: 'SetAuthorsOnZenodoRecord',
        error: FailedToSetAuthorsOnZenodoRecord,
        execute: executeSetAuthorsOnZenodoRecord(reviewId),
      }),
      Activity.retry({
        times: 10,
        schedule: Schedule.min([Schedule.exponential('10 minutes'), Schedule.spaced('12 hours')]),
      }),
    )
  }),
)
