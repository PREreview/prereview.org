import { Array, Data, Filter, Option, Result } from 'effect'
import type { EmailAddress, Name } from '../../../types/index.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = Uuid

export interface InvitationToAppear {
  readonly invitationId: Uuid
  readonly name: Name.Name
  readonly emailAddress: EmailAddress.EmailAddress
}

export class UnknownPreprintReview extends Data.TaggedError('UnknownPreprintReview') {}

export type Error = UnknownPreprintReview

export type Result = Result.Result<ReadonlyArray<InvitationToAppear>, Error>

const createFilter = (preprintReviewId: Input) =>
  Events.EventFilter({
    types: ['UnpublishedPreprintReviewImported', 'InvitationToAppearOnAPreprintReviewAddedToTheList'],
    predicates: { preprintReviewId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (!Array.some(filteredEvents, event => event._tag === 'UnpublishedPreprintReviewImported')) {
    return Result.fail(new UnknownPreprintReview())
  }

  return Result.succeed(
    Array.filterMap(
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
    ),
  )
}

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getListOfInvitationsToAppearOnAPreprintReview.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
