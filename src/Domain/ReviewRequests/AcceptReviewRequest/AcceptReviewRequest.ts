import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type AcceptReviewRequest = (input: Input) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const AcceptReviewRequest: Effect.Effect<AcceptReviewRequest, never, EventStore.EventStore> =
  Commands.makeCommand(Command)
