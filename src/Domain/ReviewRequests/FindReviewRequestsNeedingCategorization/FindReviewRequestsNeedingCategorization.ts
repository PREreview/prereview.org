import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Query, type Result } from './Query.ts'

export type FindReviewRequestsNeedingCategorization = Effect.Effect<Result, ReviewRequestsAreUnavailable>

export const FindReviewRequestsNeedingCategorization: Effect.Effect<
  FindReviewRequestsNeedingCategorization,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return pipe(
    query(),
    Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
    Effect.withSpan('ReviewRequests.findReviewRequestsNeedingCategorization'),
  )
})
