import { Data, Effect, pipe } from 'effect'
import * as AuthorInviteStore from '../../AuthorInviteStore.ts'
import { Temporal } from '../../types/index.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Uuid } from '../../types/Uuid.ts'
import { Commands, type EventStore } from '../Events/index.ts'
import type { ContactEmailAddressHasAlreadyBeenVerified } from './Errors.ts'
import { UseAuthorInviteEmailAddressFromLegacyInvite } from './UseAuthorInviteEmailAddressFromLegacyInvite.ts'
import { UseAuthorInviteEmailAddressUsingEvents } from './UseAuthorInviteEmailAddressUsingEvents.ts'

export interface Input {
  readonly orcidId: OrcidId
  readonly inviteId: Uuid
}

export class AcceptedInvitationIsNotFound extends Data.TaggedError('AcceptedInvitationIsNotFound') {}

export type Error =
  ContactEmailAddressHasAlreadyBeenVerified | AcceptedInvitationIsNotFound | Commands.UnableToHandleCommand

export const UseAuthorInviteEmailAddress: (
  input: Input,
) => Effect.Effect<void, Error, EventStore.EventStore | AuthorInviteStore.Store> = Effect.fn(
  'ContactEmailAddresses.useAuthorInviteEmailAddress',
)(
  function* (input) {
    const useEventsCommand = yield* Commands.makeCommand(UseAuthorInviteEmailAddressUsingEvents)

    const usedEvents = yield* pipe(
      useEventsCommand({ orcidId: input.orcidId, inviteId: input.inviteId, chosenAt: yield* Temporal.currentInstant }),
      Effect.as(true),
      Effect.catchTag('AcceptedInvitationIsNotFound', () => Effect.succeed(false)),
    )

    if (usedEvents) {
      return
    }

    const invite = yield* pipe(
      AuthorInviteStore.get(input.inviteId),
      Effect.catchIf(
        error => error === 'not-found',
        () => new AcceptedInvitationIsNotFound(),
      ),
    )

    if (invite.status !== 'assigned' || invite.orcid !== input.orcidId) {
      return yield* new AcceptedInvitationIsNotFound()
    }

    const useLegacyCommand = yield* Commands.makeCommand(UseAuthorInviteEmailAddressFromLegacyInvite)

    yield* useLegacyCommand({
      orcidId: input.orcidId,
      inviteId: input.inviteId,
      emailAddress: invite.emailAddress,
      chosenAt: yield* Temporal.currentInstant,
    })
  },
  Effect.catchIf(
    error => error === 'unavailable',
    () => new Commands.UnableToHandleCommand({ cause: 'unknown' }),
  ),
)
