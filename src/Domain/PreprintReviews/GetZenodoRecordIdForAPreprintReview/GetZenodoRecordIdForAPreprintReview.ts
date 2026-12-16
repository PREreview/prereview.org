import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Error, type Input, Query, type Result } from './Query.ts'

export type GetZenodoRecordIdForAPreprintReview = (
  preprintReviewId: Input,
) => Effect.Effect<Result, Error | Queries.UnableToQuery>

export const GetZenodoRecordIdForAPreprintReview: Effect.Effect<
  GetZenodoRecordIdForAPreprintReview,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (preprintReviewId: Input) =>
    pipe(
      query(preprintReviewId),
      Effect.withSpan('PreprintReviews.getZenodoRecordIdForAPreprintReview', { attributes: { preprintReviewId } }),
    )
})
