import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export { OrcidRecordConnectionIsMissingScopes } from './Command.ts'

export type ImportOrcidRecordConnection = (input: Input) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const ImportOrcidRecordConnection: Effect.Effect<ImportOrcidRecordConnection, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
