import { Effect } from 'effect'
import { Temporal } from '../../../types/index.ts'
import { Commands, type EventStore } from '../../Events/index.ts'
import { Command, type Error, type Input } from './Command.ts'

export type UseAuthorInviteEmailAddress = (
  input: Omit<Input, 'chosenAt'>,
) => Effect.Effect<void, Error | Commands.UnableToHandleCommand>

export const UseAuthorInviteEmailAddress: Effect.Effect<UseAuthorInviteEmailAddress, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const command = yield* Commands.makeCommand(Command)

    return input => Effect.flatMap(Temporal.currentInstant, chosenAt => command({ ...input, chosenAt }))
  })
