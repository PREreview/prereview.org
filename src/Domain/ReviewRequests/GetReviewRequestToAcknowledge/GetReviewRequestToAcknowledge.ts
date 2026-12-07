import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type * as Errors from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { Query } from './Query.ts'
import { type ReviewRequestToAcknowledge, ReviewRequestIsUnavailable } from './Types.ts'

export type GetReviewRequestToAcknowledge = (
  reviewRequestId: Uuid.Uuid,
) => Effect.Effect<
  ReviewRequestToAcknowledge,
  | Errors.ReviewRequestCannotBeAcknowledged
  | Errors.ReviewRequestWasAlreadyAcknowledged
  | Errors.ReviewRequestHasBeenRejected
  | Errors.ReviewRequestHasNotBeenAccepted
  | Errors.UnknownReviewRequest
  | ReviewRequestIsUnavailable
>

export const GetReviewRequestToAcknowledge: Effect.Effect<
  GetReviewRequestToAcknowledge,
  never,
  EventStore.EventStore | Preprints
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Preprints>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (reviewRequestId: Uuid.Uuid) =>
    pipe(
      query(reviewRequestId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['UnableToQuery', 'PreprintIsNotFound', 'PreprintIsUnavailable'],
        error => new ReviewRequestIsUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('ReviewRequests.getReviewRequestToAcknowledge', { attributes: { reviewRequestId } }),
    )
})
