import { Array, Data, Result, type Types } from 'effect'
import { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = Uuid.Uuid

export type Result = Result.Result<boolean, InvitationNotFound>

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

const createFilter = (invitationId: Input) =>
  Events.EventFilter({
    types: [
      'AuthorInviteForAPreprintReviewImported',
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
      'AuthorInviteDeclined',
    ],
    predicates: { invitationId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const invitation = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag(
          'AuthorInviteForAPreprintReviewImported',
          'InvitationToAppearOnADatasetReviewAddedToTheList',
          'InvitationToAppearOnADatasetReviewRemovedFromTheList',
          'InvitationToAppearOnAPreprintReviewAddedToTheList',
        ),
      ),
      () => new InvitationNotFound(),
    )

    if (invitation._tag === 'InvitationToAppearOnADatasetReviewRemovedFromTheList') {
      return yield* Result.fail(new InvitationNotFound())
    }

    if (invitation._tag === 'AuthorInviteForAPreprintReviewImported' && invitation.status._tag === 'Declined') {
      return true
    }

    return Array.some(filteredEvents, hasTag('AuthorInviteDeclined'))
  })

export const Query = Queries.OnDemandQuery({
  name: 'AuthorInvites.hasInvitationBeenDeclined.Query',
  inputSchema: Uuid.UuidSchema,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
