import { Array, Data, Option, Result } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = Uuid

export type ReviewIdForInvitation =
  { readonly type: 'dataset'; readonly id: Uuid } | { readonly type: 'preprint'; readonly id: number }

export type Result = Result.Result<ReviewIdForInvitation, InvitationNotFound>

export class InvitationNotFound extends Data.TaggedError('InvitationNotFound') {}

const createFilter = (invitationId: Input) =>
  Events.EventFilter({
    types: [
      'InvitationToAppearOnADatasetReviewAddedToTheList',
      'InvitationToAppearOnADatasetReviewRemovedFromTheList',
      'AuthorInviteForAPreprintReviewImported',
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

  if (latestEvent.value._tag === 'AuthorInviteForAPreprintReviewImported') {
    return Result.succeed({ type: 'preprint', id: latestEvent.value.preprintReviewId })
  }

  return Result.succeed({ type: 'dataset', id: latestEvent.value.datasetReviewId })
}

export const Query: Queries.OnDemandQuery<
  [Input],
  Result.Result.Success<Result>,
  Result.Result.Failure<Result>
> = Queries.OnDemandQuery({
  name: 'AuthorInvites.getReviewForInvitation.Query',
  createFilter,
  query,
})
