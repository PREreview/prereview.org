import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Input } from './Command.ts'

export type ReceiveReviewRequest = (input: Input) => Effect.Effect<void, Commands.UnableToHandleCommand>

export const ReceiveReviewRequest: Effect.Effect<ReceiveReviewRequest, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
