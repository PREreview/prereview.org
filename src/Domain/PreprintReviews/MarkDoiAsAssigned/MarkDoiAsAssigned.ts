import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type MarkDoiAsAssigned = (input: Input) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const MarkDoiAsAssigned: Effect.Effect<MarkDoiAsAssigned, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
