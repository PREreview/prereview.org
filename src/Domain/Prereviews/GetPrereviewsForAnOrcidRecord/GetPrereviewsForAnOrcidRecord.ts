import { Context, Effect, pipe, Scope } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import type { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import type { PreprintReviews } from '../../PreprintReviews/index.ts'
import { Enrich } from './Enrich.ts'
import { ListOrcidRecordPrereviewIds } from './ListOrcidRecordPrereviewIds.ts'
import {
  type DatasetPrereviewForAnOrcidRecord,
  type PreprintPrereviewForAnOrcidRecord,
  PrereviewsAreUnavailable,
} from './Types.ts'

export type GetPrereviewsForAnOrcidRecord = (
  orcidId: OrcidId.OrcidId,
) => Effect.Effect<
  ReadonlyArray<PreprintPrereviewForAnOrcidRecord | DatasetPrereviewForAnOrcidRecord>,
  PrereviewsAreUnavailable
>

export const GetPrereviewsForAnOrcidRecord: Effect.Effect<
  GetPrereviewsForAnOrcidRecord,
  never,
  DatasetReviewQueries | StatefulQueries.StatefulQueries | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))
  const listOrcidRecordPrereviewIds = yield* Queries.makeStatefulQuery(ListOrcidRecordPrereviewIds)

  return (orcidId: OrcidId.OrcidId) =>
    pipe(
      listOrcidRecordPrereviewIds({ orcidId, persona: 'public' }),
      Effect.andThen(Enrich),
      Effect.catchTag(
        [
          'DatasetReviewHasNotBeenPublished',
          'DatasetReviewIsUnavailable',
          'PrereviewIsNotFound',
          'PrereviewIsUnavailable',
          'PrereviewWasRemoved',
          'UnableToQuery',
          'UnknownDatasetReview',
        ],
        error => new PrereviewsAreUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('Prereviews.getPrereviewsForAnOrcidRecord', { attributes: { orcidId } }),
    )
})
