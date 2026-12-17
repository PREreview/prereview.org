import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Error, type Input, type PublicationStatus, Query } from './Query.ts'

export type GetPublicationStatusOfAPreprintReview = (
  preprintReviewId: Input,
) => Effect.Effect<PublicationStatus, Error | Queries.UnableToQuery>

export const GetPublicationStatusOfAPreprintReview: Effect.Effect<
  GetPublicationStatusOfAPreprintReview,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (preprintReviewId: Input) =>
    pipe(
      query(preprintReviewId),
      Effect.withSpan('PreprintReviews.getPublicationStatusOfAPreprintReview', { attributes: { preprintReviewId } }),
    )
})
