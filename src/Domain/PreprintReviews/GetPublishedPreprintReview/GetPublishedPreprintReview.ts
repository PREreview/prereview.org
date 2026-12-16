import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import type { Clubs } from '../../Clubs/index.ts'
import { type EventStore, Queries, type StatefulQueries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type { Prereviewers } from '../../Prereviewers/index.ts'
import { Enrich } from './Enrich.ts'
import { Query } from './Query.ts'
import {
  type PrereviewIsNotFound,
  PrereviewIsUnavailable,
  type PrereviewWasRemoved,
  type PublishedPreprintReview,
} from './Types.ts'
import { WasAReviewRequested } from './WasAReviewRequested.ts'

export type GetPublishedPreprintReview = (
  id: Uuid | number,
) => Effect.Effect<PublishedPreprintReview, PrereviewIsNotFound | PrereviewIsUnavailable | PrereviewWasRemoved>

export const GetPublishedPreprintReview: Effect.Effect<
  GetPublishedPreprintReview,
  never,
  Clubs | StatefulQueries.StatefulQueries | EventStore.EventStore | Preprints | Prereviewers
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Clubs | Preprints | Prereviewers>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)
  const wasAReviewRequested = yield* Queries.makeStatefulQuery(WasAReviewRequested)

  return (id: Uuid | number) =>
    pipe(
      query(id),
      Effect.andThen(Enrich(wasAReviewRequested)),
      Effect.catchTag(
        ['ClubNotFound', 'UnableToQuery', 'UnableToGetPersona', 'PreprintIsUnavailable'],
        error => new PrereviewIsUnavailable({ cause: error }),
      ),
      Effect.tapErrorTag('PrereviewIsUnavailable', ({ cause }) =>
        Effect.annotateLogs(Effect.logError('Unable to get a published preprint review'), { error: cause }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('PreprintReviews.getPublishedPreprintReview', { attributes: { preprintReviewId: id } }),
    )
})
