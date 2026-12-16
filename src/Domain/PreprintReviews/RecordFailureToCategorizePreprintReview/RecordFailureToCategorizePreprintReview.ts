import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type RecordFailureToCategorizePreprintReview = (
  input: Input,
) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const RecordFailureToCategorizePreprintReview: Effect.Effect<
  RecordFailureToCategorizePreprintReview,
  never,
  EventStore.EventStore
> = Commands.makeStatelessCommand(Command)
