import { Context, Data, Effect, pipe, Scope } from 'effect'
import type { Clubs } from '../../Clubs/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type { Prereviewers } from '../../Prereviewers/index.ts'
import type { ReviewRequests } from '../../ReviewRequests/index.ts'
import { Enrich } from './Enrich.ts'
import { type Error, type Input, Query } from './Query.ts'
import type { DataForZenodoRecord } from './Types.ts'

export class DataForZenodoRecordIsUnavailable extends Data.TaggedError('DataForZenodoRecordIsUnavailable')<{
  cause?: unknown
}> {}

export type GetDataForZenodoRecord = (
  preprintReviewId: Input,
) => Effect.Effect<DataForZenodoRecord, Error | DataForZenodoRecordIsUnavailable | Queries.UnableToQuery>

export const GetDataForZenodoRecord: Effect.Effect<
  GetDataForZenodoRecord,
  never,
  EventStore.EventStore | Clubs | Preprints | Prereviewers | ReviewRequests
> = Effect.gen(function* () {
  const context = yield* Effect.map(
    Effect.context<Clubs | Preprints | Prereviewers | ReviewRequests>(),
    Context.omit(Scope.Scope),
  )

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (preprintReviewId: Input) =>
    pipe(
      query(preprintReviewId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        [
          'UnableToGetPersona',
          'ClubNotFound',
          'PreprintIsNotFound',
          'PreprintIsUnavailable',
          'PreprintTitleIsUnavailable',
          'ReviewRequestsAreUnavailable',
        ],
        error => new DataForZenodoRecordIsUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('PreprintReviews.getDataForZenodoRecord', { attributes: { preprintReviewId } }),
    )
})
