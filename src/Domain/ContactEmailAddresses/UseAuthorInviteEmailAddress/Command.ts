import { Array, Match, Option, pipe, Result, type Types } from 'effect'
import type { EmailAddress } from '../../../types/EmailAddress.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import { AcceptedInvitationIsNotFound, ContactEmailAddressHasAlreadyBeenVerified } from '../Errors.ts'

export interface Input {
  readonly orcidId: OrcidId
  readonly inviteId: Uuid
  readonly chosenAt: Temporal.Instant
}

export type Error = ContactEmailAddressHasAlreadyBeenVerified | AcceptedInvitationIsNotFound

interface State {
  invitation?: { emailAddress: EmailAddress; acceptedBy?: OrcidId }
  contactAddress?: {
    emailAddress: EmailAddress
    verificationStatus: 'verified' | 'unverified'
  }
}

const createFilter = (input: Input) =>
  Events.EventFilter([
    {
      types: [
        'InvitationToAppearOnADatasetReviewAddedToTheList',
        'InvitationToAppearOnAPreprintReviewAddedToTheList',
        'AuthorInviteForAPreprintReviewImported',
        'AuthorInviteAccepted',
      ],
      predicates: { invitationId: input.inviteId },
    },
    {
      types: [
        'ContactAddressImported',
        'ContactAddressRecorded',
        'ContactAddressVerified',
        'AuthorInviteEmailAddressChosenAsContactAddress',
      ],
      predicates: { orcidId: input.orcidId },
    },
  ])

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  const invitationEmailAddress = pipe(
    Array.findLast(
      filteredEvents,
      hasTag(
        'InvitationToAppearOnADatasetReviewAddedToTheList',
        'InvitationToAppearOnAPreprintReviewAddedToTheList',
        'AuthorInviteForAPreprintReviewImported',
      ),
    ),
    Option.flatMap(
      Match.valueTags({
        InvitationToAppearOnADatasetReviewAddedToTheList: added =>
          Option.map(added.contactDetails, contactDetails => contactDetails.emailAddress),
        InvitationToAppearOnAPreprintReviewAddedToTheList: added =>
          Option.map(added.contactDetails, contactDetails => contactDetails.emailAddress),
        AuthorInviteForAPreprintReviewImported: ({ status }) =>
          status._tag === 'Open' || status._tag === 'Assigned' ? status.emailAddress : Option.none(),
      }),
    ),
  )

  const acceptedBy = pipe(
    Array.findLast(filteredEvents, hasTag('AuthorInviteAccepted', 'AuthorInviteForAPreprintReviewImported')),
    Option.flatMap(event => {
      if (event._tag === 'AuthorInviteAccepted') {
        return Option.some(event.orcidId)
      }

      return event.status._tag === 'Assigned' ? Option.some(event.status.orcidId) : Option.none()
    }),
  )

  const invitation: State['invitation'] = Option.match(invitationEmailAddress, {
    onNone: () => undefined,
    onSome: emailAddress => ({ emailAddress, acceptedBy: Option.getOrUndefined(acceptedBy) }),
  })

  const contactAddress: State['contactAddress'] = pipe(
    Array.findLast(
      filteredEvents,
      hasTag(
        'ContactAddressImported',
        'ContactAddressRecorded',
        'ContactAddressVerified',
        'AuthorInviteEmailAddressChosenAsContactAddress',
      ),
    ),
    Option.andThen(
      Match.valueTags({
        ContactAddressImported: imported =>
          Option.andThen(imported.emailAddress, emailAddress => ({
            emailAddress,
            verificationStatus: imported.verificationStatus,
          })),
        ContactAddressRecorded: recorded =>
          Option.andThen(recorded.emailAddress, emailAddress => ({
            emailAddress,
            verificationStatus: 'unverified' as const,
          })),
        ContactAddressVerified: verified =>
          pipe(
            Array.findLast(
              filteredEvents,
              (event): event is Events.ContactAddressImported | Events.ContactAddressRecorded =>
                (event._tag === 'ContactAddressImported' || event._tag === 'ContactAddressRecorded') &&
                event.contactAddressId === verified.contactAddressId,
            ),
            Option.andThen(recorded => recorded.emailAddress),
            Option.andThen(emailAddress => ({
              emailAddress,
              verificationStatus: 'verified' as const,
            })),
          ),
        AuthorInviteEmailAddressChosenAsContactAddress: chosen =>
          Option.andThen(chosen.emailAddress, emailAddress => ({
            emailAddress,
            verificationStatus: 'verified' as const,
          })),
      }),
    ),
    Option.getOrUndefined,
  )

  return { invitation, contactAddress }
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Result.gen(function* () {
    if (state.invitation?.acceptedBy !== input.orcidId) {
      return yield* Result.fail(new AcceptedInvitationIsNotFound())
    }

    if (state.contactAddress?.verificationStatus === 'verified') {
      return yield* Result.fail(new ContactEmailAddressHasAlreadyBeenVerified())
    }

    return Option.some(
      new Events.AuthorInviteEmailAddressChosenAsContactAddress({
        inviteId: input.inviteId,
        orcidId: input.orcidId,
        emailAddress: Option.some(state.invitation.emailAddress),
        chosenAt: input.chosenAt,
      }),
    )
  })

export const Command = Commands.Command({
  name: 'ContactEmailAddresses.useAuthorInviteEmailAddress',
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
