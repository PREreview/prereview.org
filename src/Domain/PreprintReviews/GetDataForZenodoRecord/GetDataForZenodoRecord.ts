import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type DataForZenodoRecord, type Error, type Input, Query } from './Query.ts'

export type GetDataForZenodoRecord = (
  preprintReviewId: Input,
) => Effect.Effect<DataForZenodoRecord, Error | Queries.UnableToQuery>

export const GetDataForZenodoRecord: Effect.Effect<GetDataForZenodoRecord, never, EventStore.EventStore> = Effect.gen(
  function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (preprintReviewId: Input) =>
      pipe(
        query(preprintReviewId),
        Effect.withSpan('PreprintReviews.getDataForZenodoRecord', { attributes: { preprintReviewId } }),
      )
  },
)
