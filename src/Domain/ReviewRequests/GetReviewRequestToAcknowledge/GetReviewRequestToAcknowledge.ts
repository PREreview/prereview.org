import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import type { Datasets } from '../../Datasets/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { Query } from './Query.ts'
import type { ReviewRequestToAcknowledge } from './Types.ts'

export type GetReviewRequestToAcknowledge = (
  reviewRequestId: Uuid.Uuid,
) => Effect.Effect<
  ReviewRequestToAcknowledge,
  | Errors.ReviewRequestCannotBeAcknowledged
  | Errors.ReviewRequestWasAlreadyAcknowledged
  | Errors.ReviewRequestHasBeenRejected
  | Errors.ReviewRequestHasNotBeenAccepted
  | Errors.ReviewRequestSubjectHasNotBeenRecognized
  | Errors.UnknownReviewRequest
  | Errors.ReviewRequestsAreUnavailable
>

export const GetReviewRequestToAcknowledge: Effect.Effect<
  GetReviewRequestToAcknowledge,
  never,
  Datasets | EventStore.EventStore | Preprints
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Preprints>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (reviewRequestId: Uuid.Uuid) =>
    pipe(
      query(reviewRequestId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['UnableToQuery', 'DatasetIsNotFound', 'DatasetIsUnavailable', 'PreprintIsNotFound', 'PreprintIsUnavailable'],
        error => new Errors.ReviewRequestsAreUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('ReviewRequests.getReviewRequestToAcknowledge', { attributes: { reviewRequestId } }),
    )
})
