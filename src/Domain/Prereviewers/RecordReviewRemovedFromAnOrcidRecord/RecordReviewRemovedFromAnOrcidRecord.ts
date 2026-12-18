import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type RecordReviewRemovedFromAnOrcidRecord = (input: Input) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const RecordReviewRemovedFromAnOrcidRecord: Effect.Effect<
  RecordReviewRemovedFromAnOrcidRecord,
  never,
  EventStore.EventStore
> = Commands.makeCommand(Command)
