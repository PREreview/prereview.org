import type { Effect } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export { ReviewIsAlreadyOnTheRecord, ReviewWasRemovedByThePrereviewer } from './Command.ts'

export type RecordReviewAddedToAnOrcidRecord = (
  input: Input,
) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const RecordReviewAddedToAnOrcidRecord: Effect.Effect<
  RecordReviewAddedToAnOrcidRecord,
  never,
  EventStore.EventStore
> = Commands.makeCommand(Command)
