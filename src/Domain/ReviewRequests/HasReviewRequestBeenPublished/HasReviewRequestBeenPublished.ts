import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable, type UnknownReviewRequest } from '../Errors.ts'
import { type Input, Query } from './Query.ts'

export type HasReviewRequestBeenPublished = (
  input: Input,
) => Effect.Effect<boolean, UnknownReviewRequest | ReviewRequestsAreUnavailable>

export const HasReviewRequestBeenPublished: Effect.Effect<HasReviewRequestBeenPublished, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (input: Input) =>
      pipe(
        query(input),
        Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
        Effect.withSpan('ReviewRequests.hasReviewRequestBeenPublished', { attributes: input }),
      )
  })
