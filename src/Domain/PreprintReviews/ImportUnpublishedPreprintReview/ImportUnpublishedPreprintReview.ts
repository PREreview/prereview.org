import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type ImportUnpublishedPreprintReview = (
  input: Input,
) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const ImportUnpublishedPreprintReview: Effect.Effect<
  ImportUnpublishedPreprintReview,
  never,
  EventStore.EventStore
> = Commands.makeCommand(Command)
