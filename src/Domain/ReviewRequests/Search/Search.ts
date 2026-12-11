import { Array, Context, Effect, flow, pipe, Scope, Tuple } from 'effect'
import type { Datasets } from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import { ReviewRequestsAreUnavailable } from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { type Input, SearchForPublishedReviewRequests } from './SearchForPublishedReviewRequests.ts'
import { type PageOfReviewRequests, ReviewRequestsNotFound } from './Types.ts'

export type Search = (
  query: Input,
) => Effect.Effect<PageOfReviewRequests, ReviewRequestsNotFound | ReviewRequestsAreUnavailable>

export const Search: Effect.Effect<Search, never, Datasets | Preprints | StatefulQueries.StatefulQueries> = Effect.gen(
  function* () {
    const context = yield* Effect.map(Effect.context<Datasets | Preprints>(), Context.omit(Scope.Scope))

    const searchForPublishedReviewRequests = yield* Queries.makeStatefulQuery(SearchForPublishedReviewRequests)

    return (query: Input) =>
      pipe(
        searchForPublishedReviewRequests(query),
        Effect.andThen(pageOfReviewRequests =>
          pipe(
            pageOfReviewRequests.reviewRequests,
            Effect.partition(Enrich, { concurrency: 'unbounded' }),
            Effect.map(flow(Tuple.get(0), Array.getSomes)),
            Effect.andThen(
              Array.match({
                onNonEmpty: reviewRequests => Effect.succeed({ ...pageOfReviewRequests, reviewRequests }),
                onEmpty: () => new ReviewRequestsAreUnavailable({ cause: 'no results remain after hiding failures' }),
              }),
            ),
          ),
        ),
        Effect.catchTags({
          NoReviewRequestsFound: error => new ReviewRequestsNotFound({ cause: error }),
          UnableToQuery: error => new ReviewRequestsAreUnavailable({ cause: error }),
        }),
        Effect.provideContext(context),
        Effect.withSpan('ReviewRequests.search'),
      )
  },
)
