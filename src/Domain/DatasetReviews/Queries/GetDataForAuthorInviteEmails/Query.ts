import { Array, Equal, Filter, HashSet, Option, Result, Struct, type Types } from 'effect'
import type { OrcidId } from '../../../../types/index.ts'
import { type Uuid, UuidSchema } from '../../../../types/Uuid.ts'
import type { DatasetId } from '../../../Datasets/index.ts'
import * as Events from '../../../Events/index.ts'
import { Queries } from '../../../Events/index.ts'
import * as Errors from '../../Errors.ts'
import type { InvitationToAppear } from './Types.ts'

export type Input = Uuid

export interface InvitationsToAppearDetails {
  readonly author: { readonly orcidId: OrcidId.OrcidId; readonly persona: 'public' | 'pseudonym' }
  readonly datasetId: DatasetId
  readonly invitations: ReadonlyArray<InvitationToAppear>
}

export type Error = Errors.UnknownDatasetReview

export type Result = Result.Result<InvitationsToAppearDetails, Error>

const createFilter = (datasetReviewId: Input) =>
  Events.EventFilter({
    types: [
      'DatasetReviewWasStarted',
      'PersonaForDatasetReviewWasChosen',
      'AnsweredIfOthersNeedToBeListedOnTheReview',
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
    ],
    predicates: { datasetReviewId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const started = yield* Result.fromOption(
      Array.findLast(filteredEvents, hasTag('DatasetReviewWasStarted')),
      () => new Errors.UnknownDatasetReview({}),
    )

    const persona = Option.match(Array.findLast(filteredEvents, hasTag('PersonaForDatasetReviewWasChosen')), {
      onSome: Struct.get('persona'),
      onNone: () => 'public' as const,
    })

    return {
      author: { orcidId: started.authorId, persona },
      datasetId: started.datasetId,
      invitations: getInvitations(filteredEvents),
    }
  })

const getInvitations = (events: ReadonlyArray<Events.Event>): ReadonlyArray<InvitationToAppear> => {
  const needInvitations = Option.map(
    Array.findLast(events, hasTag('AnsweredIfOthersNeedToBeListedOnTheReview')),
    Struct.get('answer'),
  )

  if (!Equal.equals(needInvitations, Option.some('yes'))) {
    return []
  }

  const removedInvitations = HashSet.fromIterable(
    Array.map(
      Array.filter(events, hasTag('InvitationToAppearOnADatasetReviewRemovedFromTheList')),
      Struct.get('invitationId'),
    ),
  )

  return Array.filterMap(
    Array.filter(
      Array.filter(events, hasTag('InvitationToAppearOnADatasetReviewAddedToTheList')),
      invitation => !HashSet.has(removedInvitations, invitation.invitationId),
    ),
    Filter.fromPredicateOption(invitation =>
      Option.map(invitation.contactDetails, contactDetails => ({
        invitationId: invitation.invitationId,
        name: contactDetails.name,
        emailAddress: contactDetails.emailAddress,
      })),
    ),
  )
}

export const Query = Queries.OnDemandQuery({
  name: 'DatasetReviews.getDataForAuthorInviteEmails.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
