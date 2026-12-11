import { Effect, pipe, Schema } from 'effect'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { type IndeterminatePreprintId, IndeterminatePreprintIdFromStringSchema } from '../../Preprints/index.ts'
import type { GetPublishedPreprintReview, PublishedPreprintReview } from '../GetPublishedPreprintReview/index.ts'
import { ListPreprintReviewIds } from './ListPreprintReviewIds.ts'
import { PrereviewsAreUnavailable } from './Types.ts'

export type GetPublishedPreprintReviewsForAPreprint = (
  preprintId: IndeterminatePreprintId,
) => Effect.Effect<ReadonlyArray<PublishedPreprintReview>, PrereviewsAreUnavailable>

export const GetPublishedPreprintReviewsForAPreprint = (
  getPublishedPreprintReview: GetPublishedPreprintReview,
): Effect.Effect<GetPublishedPreprintReviewsForAPreprint, never, StatefulQueries.StatefulQueries> =>
  Effect.gen(function* () {
    const listPreprintReviewIds = yield* Queries.makeStatefulQuery(ListPreprintReviewIds)

    return (preprintId: IndeterminatePreprintId) =>
      pipe(
        listPreprintReviewIds(preprintId),
        Effect.andThen(Effect.forEach(getPublishedPreprintReview, { concurrency: 'unbounded' })),
        Effect.catchTag(
          ['PrereviewIsNotFound', 'PrereviewIsUnavailable', 'PrereviewWasRemoved', 'UnableToQuery'],
          error => new PrereviewsAreUnavailable({ cause: error }),
        ),
        Effect.tapErrorTag('PrereviewsAreUnavailable', ({ cause }) =>
          Effect.annotateLogs(Effect.logError('Unable to get the published reviews of a preprint'), { error: cause }),
        ),
        Effect.withSpan('PreprintReviews.getPublishedPreprintReviewsForAPreprint', {
          attributes: { preprintId: Schema.encodeSync(IndeterminatePreprintIdFromStringSchema)(preprintId) },
        }),
      )
  })
