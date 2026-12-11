import { Array, Context, Effect, flow, pipe, Scope, Tuple } from 'effect'
import type { Datasets } from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import { Enrich } from './Enrich.ts'
import { ListRecentReviewRequests } from './ListRecentReviewRequests.ts'
import type { RecentReviewRequest } from './Types.ts'

export type GetFiveMostRecent = Effect.Effect<ReadonlyArray<RecentReviewRequest>>

export const GetFiveMostRecent: Effect.Effect<
  GetFiveMostRecent,
  never,
  Datasets | Preprints | StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Preprints>(), Context.omit(Scope.Scope))

  const listRecentReviewRequests = yield* Queries.makeStatefulQuery(ListRecentReviewRequests)

  return pipe(
    listRecentReviewRequests(),
    Effect.andThen(Effect.partition(Enrich, { concurrency: 'unbounded' })),
    Effect.map(flow(Tuple.get(0), Array.getSomes)),
    Effect.orElseSucceed(Array.empty),
    Effect.provideContext(context),
    Effect.withSpan('ReviewRequests.getFiveMostRecent'),
  )
})
