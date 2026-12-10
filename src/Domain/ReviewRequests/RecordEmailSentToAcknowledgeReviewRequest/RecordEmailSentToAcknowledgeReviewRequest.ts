import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type RecordEmailSentToAcknowledgeReviewRequest = (
  input: Input,
) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const RecordEmailSentToAcknowledgeReviewRequest: Effect.Effect<
  RecordEmailSentToAcknowledgeReviewRequest,
  never,
  EventStore.EventStore
> = Commands.makeStatelessCommand(Command)
