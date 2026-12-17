import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Error, type Input, type InvitationToAppear, Query } from './Query.ts'

export type GetListOfInvitationsToAppearOnAPreprintReview = (
  preprintReviewId: Input,
) => Effect.Effect<ReadonlyArray<InvitationToAppear>, Error | Queries.UnableToQuery>

export const GetListOfInvitationsToAppearOnAPreprintReview: Effect.Effect<
  GetListOfInvitationsToAppearOnAPreprintReview,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (preprintReviewId: Input) =>
    pipe(
      query(preprintReviewId),
      Effect.withSpan('PreprintReviews.getListOfInvitationsToAppearOnAPreprintReview', {
        attributes: { preprintReviewId },
      }),
    )
})
