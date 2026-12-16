import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Error, type Input, type PreprintReviewToCategorize, Query } from './Query.ts'

export type GetPreprintReviewToCategorize = (
  preprintReviewId: Input,
) => Effect.Effect<PreprintReviewToCategorize, Error | Queries.UnableToQuery>

export const GetPreprintReviewToCategorize: Effect.Effect<GetPreprintReviewToCategorize, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (preprintReviewId: Input) =>
      pipe(
        query(preprintReviewId),
        Effect.withSpan('PreprintReviews.getPreprintReviewToCategorize', { attributes: { preprintReviewId } }),
      )
  })
