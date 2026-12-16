import { Array, Data, Match, Option, Result } from 'effect'
import type { Uuid } from '../../types/Uuid.ts'
import * as Events from '../Events/index.ts'
import { Queries } from '../Events/index.ts'

export type Input = Uuid

export type Result = Result.Result<Uuid | number, InvitationNotFound>

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

const createFilter = (invitationId: Input) =>
  Events.EventFilter({
    types: [
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
      'AuthorInviteForAPreprintReviewImported',
      'InvitationToAppearOnAPreprintReviewAddedToTheList',
    ],
    predicates: { invitationId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filter = createFilter(input)

  const filteredEvents = Array.filter(events, Events.matches(filter))

  const latestEvent = Array.last(filteredEvents)

  if (Option.isNone(latestEvent) || latestEvent.value._tag === 'InvitationToAppearOnADatasetReviewRemovedFromTheList') {
    return Result.fail(new InvitationNotFound())
  }

  return Result.succeed(
    Match.valueTags(latestEvent.value, {
      AuthorInviteForAPreprintReviewImported: ({ preprintReviewId }) => preprintReviewId,
      InvitationToAppearOnAPreprintReviewAddedToTheList: ({ preprintReviewId }) => preprintReviewId,
      InvitationToAppearOnADatasetReviewAddedToTheList: ({ datasetReviewId }) => datasetReviewId,
    }),
  )
}

export const GetReviewIdForInvitation: Queries.OnDemandQuery<
  [Input],
  Result.Result.Success<Result>,
  Result.Result.Failure<Result>
> = Queries.OnDemandQuery({
  name: 'AuthorInvites.getReviewIdForInvitation',
  createFilter,
  query,
})
