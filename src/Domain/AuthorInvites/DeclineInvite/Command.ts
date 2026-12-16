import { Array, Data, Match, Option, Result, type Types } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly invitationId: Uuid.Uuid
  readonly reviewId: Uuid.Uuid | number
  readonly declinedAt: Temporal.Instant
}

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

export class InvitationHasBeenAccepted extends Data.TaggedError('InvitationHasBeenAccepted') {}

export type Error = InvitationNotFound | InvitationHasBeenAccepted

type State = NoSuchInvitation | PendingInvitation | OpenInvitation | DeclinedInvitation | AcceptedInvitation

class NoSuchInvitation extends Data.TaggedClass('NoSuchInvitation') {}

class PendingInvitation extends Data.TaggedClass('PendingInvitation') {}

class OpenInvitation extends Data.TaggedClass('OpenInvitation') {}

class DeclinedInvitation extends Data.TaggedClass('DeclinedInvitation') {}

class AcceptedInvitation extends Data.TaggedClass('AcceptedInvitation') {}

const createFilter = (input: Input) => {
  if (typeof input.reviewId === 'number') {
    return Events.EventFilter({
      types: ['AuthorInviteForAPreprintReviewImported', 'AuthorInviteAccepted', 'AuthorInviteDeclined'],
      predicates: { invitationId: input.invitationId },
    })
  }

  return Events.EventFilter([
    {
      types: [
        'InvitationToAppearOnADatasetReviewAddedToTheList',
        'InvitationToAppearOnADatasetReviewRemovedFromTheList',
        'InvitationToAppearOnAPreprintReviewAddedToTheList',
        'AuthorInviteAccepted',
        'AuthorInviteDeclined',
      ],
      predicates: { invitationId: input.invitationId },
    },
    {
      types: ['PublicationOfDatasetReviewWasRequested'],
      predicates: { datasetReviewId: input.reviewId },
    },
    {
      types: ['PreprintReviewWasPublished'],
      predicates: { preprintReviewId: input.reviewId },
    },
  ])
}

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  const eventWeAreInterestedIn = Array.findLast(
    filteredEvents,
    hasTag(
      'AuthorInviteForAPreprintReviewImported',
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
      'AuthorInviteAccepted',
      'AuthorInviteDeclined',
    ),
  )

  if (Option.isNone(eventWeAreInterestedIn)) {
    return new NoSuchInvitation()
  }

  return Match.valueTags(eventWeAreInterestedIn.value, {
    AuthorInviteAccepted: () => new AcceptedInvitation(),
    AuthorInviteDeclined: () => new DeclinedInvitation(),
    InvitationToAppearOnADatasetReviewAddedToTheList: ({ datasetReviewId }) =>
      Array.some(
        filteredEvents,
        event => event._tag === 'PublicationOfDatasetReviewWasRequested' && event.datasetReviewId === datasetReviewId,
      )
        ? new OpenInvitation()
        : new PendingInvitation(),
    InvitationToAppearOnADatasetReviewRemovedFromTheList: () => new NoSuchInvitation(),
    InvitationToAppearOnAPreprintReviewAddedToTheList: ({ preprintReviewId }) =>
      Array.some(
        filteredEvents,
        event => event._tag === 'PreprintReviewWasPublished' && event.preprintReviewId === preprintReviewId,
      )
        ? new OpenInvitation()
        : new PendingInvitation(),
    AuthorInviteForAPreprintReviewImported: ({ status }) =>
      Match.valueTags(status, {
        Open: () => new OpenInvitation(),
        Declined: () => new DeclinedInvitation(),
        Assigned: () => new AcceptedInvitation(),
        Completed: () => new AcceptedInvitation(),
      }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NoSuchInvitation: () => Result.fail(new InvitationNotFound()),
    PendingInvitation: () => Result.fail(new InvitationNotFound()),
    OpenInvitation: () =>
      Result.succeedSome(
        new Events.AuthorInviteDeclined({ invitationId: input.invitationId, declinedAt: input.declinedAt }),
      ),
    DeclinedInvitation: () => Result.succeedNone,
    AcceptedInvitation: () => Result.fail(new InvitationHasBeenAccepted()),
  })

export const Command = Commands.Command({
  name: 'AuthorInvites.declineInvite',
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
