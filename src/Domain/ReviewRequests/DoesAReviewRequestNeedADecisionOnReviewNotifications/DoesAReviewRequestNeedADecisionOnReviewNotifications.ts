import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenPublished,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type DecisionOnReviewNotifications, type Input, Query } from './Query.ts'

export type DoesAReviewRequestNeedADecisionOnReviewNotifications = (
  input: Input,
) => Effect.Effect<
  DecisionOnReviewNotifications,
  UnknownReviewRequest | ReviewRequestHasBeenPublished | ReviewRequestsAreUnavailable
>

export const DoesAReviewRequestNeedADecisionOnReviewNotifications: Effect.Effect<
  DoesAReviewRequestNeedADecisionOnReviewNotifications,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.doesAReviewRequestNeedADecisionOnReviewNotifications', { attributes: input }),
    )
})
