import { Effect } from 'effect'
import { Temporal } from '../../types/index.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Uuid } from '../../types/Uuid.ts'
import { Commands, type EventStore } from '../Events/index.ts'
import type { AcceptedInvitationIsNotFound, ContactEmailAddressHasAlreadyBeenVerified } from './Errors.ts'
import { UseAuthorInviteEmailAddressUsingEvents } from './UseAuthorInviteEmailAddressUsingEvents.ts'

export interface Input {
  readonly orcidId: OrcidId
  readonly inviteId: Uuid
}

export type Error =
  ContactEmailAddressHasAlreadyBeenVerified | AcceptedInvitationIsNotFound | Commands.UnableToHandleCommand

export const UseAuthorInviteEmailAddress: (input: Input) => Effect.Effect<void, Error, EventStore.EventStore> =
  Effect.fn('ContactEmailAddresses.useAuthorInviteEmailAddress')(function* (input) {
    const command = yield* Commands.makeCommand(UseAuthorInviteEmailAddressUsingEvents)

    yield* command({ orcidId: input.orcidId, inviteId: input.inviteId, chosenAt: yield* Temporal.currentInstant })
  })
