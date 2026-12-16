import { Array, Data, Match, Option, Result, type Types } from 'effect'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Instant } from '../../types/Temporal.ts'
import type { Uuid } from '../../types/Uuid.ts'
import * as Events from '../Events/index.ts'
import { Commands } from '../Events/index.ts'

export interface Input {
  readonly invitationId: Uuid
  readonly reviewId: Uuid | number
  readonly orcidId: OrcidId
  readonly acceptedAt: Instant
}

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

export class InvitationHasAlreadyBeenAcceptedByAnotherPrereviewer extends Data.TaggedError(
  'InvitationHasAlreadyBeenAcceptedByAnotherPrereviewer',
) {}

export class InvitationHasBeenDeclined extends Data.TaggedError('InvitationHasBeenDeclined') {}

export type Error =
  InvitationNotFound | InvitationHasAlreadyBeenAcceptedByAnotherPrereviewer | InvitationHasBeenDeclined

class NoSuchInvitation extends Data.TaggedClass('NoSuchInvitation') {}
class PendingInvitation extends Data.TaggedClass('PendingInvitation') {}
class OpenInvitation extends Data.TaggedClass('OpenInvitation') {}
class AcceptedInvitation extends Data.TaggedClass('AcceptedInvitation')<{ acceptedBy: OrcidId }> {}
class DeclinedInvitation extends Data.TaggedClass('DeclinedInvitation') {}

type State = NoSuchInvitation | PendingInvitation | OpenInvitation | AcceptedInvitation | DeclinedInvitation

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
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
      'AuthorInviteForAPreprintReviewImported',
      'AuthorInviteAccepted',
      'AuthorInviteDeclined',
    ),
  )

  if (Option.isNone(eventWeAreInterestedIn)) {
    return new NoSuchInvitation()
  }

  if (eventWeAreInterestedIn.value._tag === 'AuthorInviteAccepted') {
    return new AcceptedInvitation({ acceptedBy: eventWeAreInterestedIn.value.orcidId })
  }

  if (eventWeAreInterestedIn.value._tag === 'InvitationToAppearOnADatasetReviewRemovedFromTheList') {
    return new NoSuchInvitation()
  }

  if (eventWeAreInterestedIn.value._tag === 'AuthorInviteDeclined') {
    return new DeclinedInvitation()
  }

  if (eventWeAreInterestedIn.value._tag === 'AuthorInviteForAPreprintReviewImported') {
    return Match.valueTags(eventWeAreInterestedIn.value.status, {
      Open: () => new OpenInvitation(),
      Declined: () => new DeclinedInvitation(),
      Assigned: ({ orcidId }) => new AcceptedInvitation({ acceptedBy: orcidId }),
      Completed: ({ orcidId }) => new AcceptedInvitation({ acceptedBy: orcidId }),
    })
  }

  if (eventWeAreInterestedIn.value._tag === 'InvitationToAppearOnAPreprintReviewAddedToTheList') {
    const preprintReviewId = eventWeAreInterestedIn.value.preprintReviewId

    if (
      !Array.some(
        filteredEvents,
        event => event._tag === 'PreprintReviewWasPublished' && event.preprintReviewId === preprintReviewId,
      )
    ) {
      return new PendingInvitation()
    }

    return new OpenInvitation()
  }

  const datasetReviewId = eventWeAreInterestedIn.value.datasetReviewId

  if (
    !Array.some(
      filteredEvents,
      event => event._tag === 'PublicationOfDatasetReviewWasRequested' && event.datasetReviewId === datasetReviewId,
    )
  ) {
    return new PendingInvitation()
  }

  return new OpenInvitation()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NoSuchInvitation: () => Result.fail(new InvitationNotFound()),
    PendingInvitation: () => Result.fail(new InvitationNotFound()),
    OpenInvitation: () => Result.succeed(Option.some(new Events.AuthorInviteAccepted(input))),
    DeclinedInvitation: () => Result.fail(new InvitationHasBeenDeclined()),
    AcceptedInvitation: ({ acceptedBy }) =>
      acceptedBy === input.orcidId
        ? Result.succeed(Option.none())
        : Result.fail(new InvitationHasAlreadyBeenAcceptedByAnotherPrereviewer()),
  })

export const AcceptInvite = Commands.Command({
  name: 'AuthorInvites.acceptInvite',
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
