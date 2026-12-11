import { Array, Context, Effect, pipe, Scope } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import type { Datasets } from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { ListPublishedReviewRequests } from './ListPublishedReviewRequests.ts'
import type { ReviewRequestForPrereviewer } from './Types.ts'

export type ListForPrereviewer = (
  requesterId: OrcidId.OrcidId,
) => Effect.Effect<ReadonlyArray<ReviewRequestForPrereviewer>, ReviewRequestsAreUnavailable>

export const ListForPrereviewer: Effect.Effect<
  ListForPrereviewer,
  never,
  Datasets | Preprints | StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Preprints>(), Context.omit(Scope.Scope))

  const listPublishedReviewRequests = yield* Queries.makeStatefulQuery(ListPublishedReviewRequests)

  return (requesterId: OrcidId.OrcidId) =>
    pipe(
      listPublishedReviewRequests({ requesterId }),
      Effect.andThen(Effect.forEach(Enrich, { concurrency: 'unbounded' })),
      Effect.map(Array.getSomes),
      Effect.catchTag(
        ['UnableToQuery', 'DatasetIsNotFound', 'DatasetIsUnavailable', 'PreprintIsNotFound', 'PreprintIsUnavailable'],
        error => new ReviewRequestsAreUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('ReviewRequests.listForPrereviewer'),
    )
})
