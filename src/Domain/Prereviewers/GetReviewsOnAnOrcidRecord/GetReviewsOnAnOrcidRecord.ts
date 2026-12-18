import { Effect, pipe } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import { Query, type ReviewsOnAnOrcidRecord } from './Query.ts'

export type { ReviewsOnAnOrcidRecord } from './Query.ts'

export type GetReviewsOnAnOrcidRecord = (
  orcidId: OrcidId.OrcidId,
) => Effect.Effect<ReviewsOnAnOrcidRecord, Queries.UnableToQuery>

export const GetReviewsOnAnOrcidRecord: Effect.Effect<GetReviewsOnAnOrcidRecord, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (orcidId: OrcidId.OrcidId) =>
      pipe(query(orcidId), Effect.withSpan('Prereviewers.getReviewsOnAnOrcidRecord', { attributes: { orcidId } }))
  })
