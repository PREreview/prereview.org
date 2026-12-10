import { Schema } from 'effect'
import { Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  sentAt: Temporal.InstantSchema,
  reviewRequestId: Uuid.UuidSchema,
})

const decide = (input: Input): Events.ReviewRequestEvent => {
  return new Events.EmailToAcknowledgeAReviewRequestWasSent(input)
}

export const RecordEmailSentToAcknowledgeReviewRequest = Commands.StatelessCommand({
  name: 'ReviewRequestCommands.recordEmailSentToAcknowledgeReviewRequest',
  inputSchema: Input,
  decide,
})
