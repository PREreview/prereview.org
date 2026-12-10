import { Schema } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  failedAt: Temporal.InstantSchema,
  failureMessage: Schema.String,
  reviewRequestId: Uuid.UuidSchema,
})

const decide = (input: Input): Events.ReviewRequestEvent => {
  return new Events.FailedToCategorizeAReviewRequest(input)
}

export const RecordFailureToCategorizeReviewRequest = Commands.StatelessCommand({
  name: 'ReviewRequestCommands.recordFailureToCategorizeReviewRequest',
  inputSchema: Input,
  decide,
})
