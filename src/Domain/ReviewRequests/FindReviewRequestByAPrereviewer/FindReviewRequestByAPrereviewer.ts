import { Effect, pipe } from 'effect'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { type Input, Query, type Result } from './Query.ts'

export type FindReviewRequestByAPrereviewer = (input: Input) => Effect.Effect<Result, ReviewRequestsAreUnavailable>

export const FindReviewRequestByAPrereviewer: Effect.Effect<
  FindReviewRequestByAPrereviewer,
  never,
  StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const query = yield* Queries.makeStatefulQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.findReviewRequestByAPrereviewer', {
        attributes: { requesterId: input.requesterId, subject: input.subject },
      }),
    )
})
