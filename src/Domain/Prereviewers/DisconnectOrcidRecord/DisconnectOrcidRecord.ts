import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type DisconnectOrcidRecord = (input: Input) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const DisconnectOrcidRecord: Effect.Effect<DisconnectOrcidRecord, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
