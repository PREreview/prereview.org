import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type ConnectOrcidRecord = (input: Input) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const ConnectOrcidRecord: Effect.Effect<ConnectOrcidRecord, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
