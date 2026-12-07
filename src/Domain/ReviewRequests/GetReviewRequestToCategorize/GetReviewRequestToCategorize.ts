import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type { UnknownReviewRequest } from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { Query } from './Query.ts'
import { ReviewRequestIsUnavailable, type ReviewRequestToCategorize } from './Types.ts'

export type GetReviewRequestToCategorize = (
  reviewRequestId: Uuid.Uuid,
) => Effect.Effect<ReviewRequestToCategorize, UnknownReviewRequest | ReviewRequestIsUnavailable>

export const GetReviewRequestToCategorize: Effect.Effect<
  GetReviewRequestToCategorize,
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
      Effect.withSpan('ReviewRequests.getReviewRequestToCategorize', { attributes: { reviewRequestId } }),
    )
})
