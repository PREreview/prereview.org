import { Context, Effect, pipe, Scope } from 'effect'
import type { Datasets } from '../../Datasets/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import { ReviewRequestsAreUnavailable, type UnknownReviewRequest } from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { type Input, Query } from './Query.ts'
import type { ReviewRequestForAPrereviewer } from './Types.ts'

export type GetReviewRequestForAPrereviewer = (
  input: Input,
) => Effect.Effect<ReviewRequestForAPrereviewer, UnknownReviewRequest | ReviewRequestsAreUnavailable>

export const GetReviewRequestForAPrereviewer: Effect.Effect<
  GetReviewRequestForAPrereviewer,
  never,
  Datasets | Preprints | EventStore.EventStore
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Preprints>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['UnableToQuery', 'DatasetIsNotFound', 'DatasetIsUnavailable', 'PreprintIsNotFound', 'PreprintIsUnavailable'],
        error => new ReviewRequestsAreUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('ReviewRequests.getReviewRequestForAPrereviewer', { attributes: input }),
    )
})
