import { Effect, pipe } from 'effect'
import type { Doi, Uuid } from '../../../types/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { type PrereviewIsNotFound, PrereviewIsUnavailable } from '../Prereview.ts'
import { Query } from './Query.ts'

export type GetPrereviewIdForADoi = (
  doi: Doi.Doi,
) => Effect.Effect<Uuid.Uuid | number, PrereviewIsNotFound | PrereviewIsUnavailable>

export const GetPrereviewIdForADoi: Effect.Effect<GetPrereviewIdForADoi, never, StatefulQueries.StatefulQueries> =
  Effect.gen(function* () {
    const query = yield* Queries.makeStatefulQuery(Query)

    return (doi: Doi.Doi) =>
      pipe(
        query(doi),
        Effect.catchTag('UnableToQuery', error => new PrereviewIsUnavailable({ cause: error })),
        Effect.withSpan('Prereviews.getPrereviewIdForADoi', { attributes: { doi } }),
      )
  })
