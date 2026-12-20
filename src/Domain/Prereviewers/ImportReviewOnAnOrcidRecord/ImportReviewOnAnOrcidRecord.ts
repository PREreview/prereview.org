import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type ImportReviewOnAnOrcidRecord = (input: Input) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const ImportReviewOnAnOrcidRecord: Effect.Effect<ImportReviewOnAnOrcidRecord, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
