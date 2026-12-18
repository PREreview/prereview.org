import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type RecordPrereviewerRemovedAReviewFromTheirOrcidRecord = (
  input: Input,
) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const RecordPrereviewerRemovedAReviewFromTheirOrcidRecord: Effect.Effect<
  RecordPrereviewerRemovedAReviewFromTheirOrcidRecord,
  never,
  EventStore.EventStore
> = Commands.makeCommand(Command)
