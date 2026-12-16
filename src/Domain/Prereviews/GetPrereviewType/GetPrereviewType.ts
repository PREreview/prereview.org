import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { PrereviewIsUnavailable } from '../Prereview.ts'
import { type Error, type Input, Query, type Result } from './Query.ts'

export type GetPrereviewType = (id: Input) => Effect.Effect<Result, Error | PrereviewIsUnavailable>

export const GetPrereviewType: Effect.Effect<GetPrereviewType, never, EventStore.EventStore> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (id: Input) =>
    pipe(
      query(id),
      Effect.catchTag('UnableToQuery', error => new PrereviewIsUnavailable({ cause: error })),
      Effect.withSpan('Prereviews.getPrereviewType', { attributes: { id } }),
    )
})
