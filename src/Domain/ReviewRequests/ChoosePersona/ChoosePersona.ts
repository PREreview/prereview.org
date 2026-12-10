import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type ChoosePersona = (input: Input) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const ChoosePersona: Effect.Effect<ChoosePersona, never, EventStore.EventStore> = Commands.makeCommand(Command)
