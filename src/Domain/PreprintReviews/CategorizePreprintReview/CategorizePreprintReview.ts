import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type CategorizePreprintReview = (input: Input) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const CategorizePreprintReview: Effect.Effect<CategorizePreprintReview, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
