import { Array, Data, Match, Option, Result } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly invitationId: Uuid.Uuid
  readonly declinedAt: Temporal.Instant
}

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

export class InvitationHasBeenAccepted extends Data.TaggedError('InvitationHasBeenAccepted') {}

export type Error = InvitationNotFound | InvitationHasBeenAccepted

type State = NoSuchInvitation | OpenInvitation | DeclinedInvitation | AcceptedInvitation

class NoSuchInvitation extends Data.TaggedClass('NoSuchInvitation') {}

class OpenInvitation extends Data.TaggedClass('OpenInvitation') {}

class DeclinedInvitation extends Data.TaggedClass('DeclinedInvitation') {}

class AcceptedInvitation extends Data.TaggedClass('AcceptedInvitation') {}

const createFilter = ({ invitationId }: Input) =>
  Events.EventFilter({
    types: ['AuthorInviteForAPreprintReviewImported', 'AuthorInviteAccepted', 'AuthorInviteDeclined'],
    predicates: { invitationId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Option.match(Array.findLast(events, Events.matches(createFilter(input))), {
    onNone: () => new NoSuchInvitation(),
    onSome: event =>
      Match.valueTags(event, {
        AuthorInviteAccepted: () => new AcceptedInvitation(),
        AuthorInviteDeclined: () => new DeclinedInvitation(),
        AuthorInviteForAPreprintReviewImported: ({ status }) =>
          Match.valueTags(status, {
            Open: () => new OpenInvitation(),
            Declined: () => new DeclinedInvitation(),
            Assigned: () => new AcceptedInvitation(),
            Completed: () => new AcceptedInvitation(),
          }),
      }),
  })

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NoSuchInvitation: () => Result.fail(new InvitationNotFound()),
    OpenInvitation: () => Result.succeedSome(new Events.AuthorInviteDeclined(input)),
    DeclinedInvitation: () => Result.succeedNone,
    AcceptedInvitation: () => Result.fail(new InvitationHasBeenAccepted()),
  })

export const Command = Commands.Command({
  name: 'AuthorInvites.declineInvite',
  createFilter,
  foldState,
  decide,
})
