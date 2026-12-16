import { Array, Data, Option, pipe, Result, Schema } from 'effect'
import type { EmailAddress } from '../../../types/EmailAddress.ts'
import { type OrcidId, OrcidIdSchema } from '../../../types/OrcidId.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export interface Input {
  readonly reviewId: Uuid | number
  readonly orcidId: OrcidId
}

export interface AcceptedInvitation {
  readonly invitationId: Uuid
  readonly emailAddress: Option.Option<EmailAddress>
}

export type Result = Result.Result<Array.NonEmptyReadonlyArray<AcceptedInvitation>, InvitationNotFound>

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

const createFilter = (input: Input) => {
  if (typeof input.reviewId === 'number') {
    return Events.EventFilter([
      { types: ['AuthorInviteForAPreprintReviewImported'], predicates: { preprintReviewId: input.reviewId } },
      { types: ['AuthorInviteAccepted'], predicates: { reviewId: input.reviewId, orcidId: input.orcidId } },
    ])
  }

  return Events.EventFilter([
    {
      types: ['InvitationToAppearOnADatasetReviewAddedToTheList'],
      predicates: { datasetReviewId: input.reviewId },
    },
    {
      types: ['InvitationToAppearOnAPreprintReviewAddedToTheList'],
      predicates: { preprintReviewId: input.reviewId },
    },
    { types: ['AuthorInviteAccepted'], predicates: { reviewId: input.reviewId, orcidId: input.orcidId } },
  ])
}

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  const invitationIds = Array.dedupe(
    Array.flatMap(filteredEvents, event => {
      if (event._tag === 'AuthorInviteAccepted') {
        return [event.invitationId]
      }

      if (
        event._tag === 'AuthorInviteForAPreprintReviewImported' &&
        (event.status._tag === 'Assigned' || event.status._tag === 'Completed') &&
        event.status.orcidId === input.orcidId
      ) {
        return [event.invitationId]
      }

      return []
    }),
  )

  return Array.match(invitationIds, {
    onEmpty: () => Result.fail(new InvitationNotFound()),
    onNonEmpty: invitationIds =>
      Result.succeed(
        Array.map(invitationIds, invitationId => ({
          invitationId,
          emailAddress: getEmailAddress(filteredEvents, invitationId),
        })),
      ),
  })
}

const getEmailAddress = (events: ReadonlyArray<Events.Event>, invitationId: Uuid): Option.Option<EmailAddress> =>
  pipe(
    Array.findLast(
      events,
      (
        event,
      ): event is
        | Events.InvitationToAppearOnADatasetReviewAddedToTheList
        | Events.InvitationToAppearOnAPreprintReviewAddedToTheList
        | Events.AuthorInviteForAPreprintReviewImported =>
        (event._tag === 'InvitationToAppearOnADatasetReviewAddedToTheList' ||
          event._tag === 'InvitationToAppearOnAPreprintReviewAddedToTheList' ||
          event._tag === 'AuthorInviteForAPreprintReviewImported') &&
        event.invitationId === invitationId,
    ),
    Option.flatMap(event => {
      if (event._tag !== 'AuthorInviteForAPreprintReviewImported') {
        return Option.map(event.contactDetails, contactDetails => contactDetails.emailAddress)
      }

      return event.status._tag === 'Open' || event.status._tag === 'Assigned'
        ? event.status.emailAddress
        : Option.none()
    }),
  )

export const Query = Queries.OnDemandQuery({
  name: 'AuthorInvites.getAcceptedInvitations.Query',
  inputSchema: Schema.Struct({ reviewId: Schema.Union([UuidSchema, Schema.Int]), orcidId: OrcidIdSchema }),
  createFilter,
  query,
})
