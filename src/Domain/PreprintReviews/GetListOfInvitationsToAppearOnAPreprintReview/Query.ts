import { Array, Data, Filter, Option, Result } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'
import type { InvitationToAppear } from './Types.ts'

export type Input = Uuid

export interface InvitationsToAppearDetails {
  readonly author: { readonly orcidId: OrcidId.OrcidId; readonly persona: 'public' | 'pseudonym' }
  readonly preprintId: IndeterminatePreprintId
  readonly invitations: ReadonlyArray<InvitationToAppear>
}

export class UnknownPreprintReview extends Data.TaggedError('UnknownPreprintReview') {}

export type Error = UnknownPreprintReview

export type Result = Result.Result<InvitationsToAppearDetails, Error>

const createFilter = (preprintReviewId: Input) =>
  Events.EventFilter({
    types: ['UnpublishedPreprintReviewImported', 'InvitationToAppearOnAPreprintReviewAddedToTheList'],
    predicates: { preprintReviewId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  const imported = Array.findLast(filteredEvents, event => event._tag === 'UnpublishedPreprintReviewImported')

  if (Option.isNone(imported)) {
    return Result.fail(new UnknownPreprintReview())
  }

  const invitations = Array.filterMap(
    filteredEvents,
    Filter.fromPredicateOption(event =>
      event._tag === 'InvitationToAppearOnAPreprintReviewAddedToTheList'
        ? Option.map(event.contactDetails, contactDetails => ({
            invitationId: event.invitationId,
            name: contactDetails.name,
            emailAddress: contactDetails.emailAddress,
          }))
        : Option.none(),
    ),
  )

  return Result.succeed({
    author: { orcidId: imported.value.authorId, persona: imported.value.persona },
    preprintId: imported.value.preprintId,
    invitations,
  })
}

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getListOfInvitationsToAppearOnAPreprintReview.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
