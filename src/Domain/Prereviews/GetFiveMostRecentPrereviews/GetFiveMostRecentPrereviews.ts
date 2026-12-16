import { Array, Context, Effect, flow, Option, pipe, Scope, Struct, Tuple } from 'effect'
import { Temporal } from '../../../types/index.ts'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { PreprintReviews, type PublishedPreprintReview } from '../../PreprintReviews/index.ts'
import { matchPersona } from '../../Prereviewers/index.ts'
import { RecentDatasetPrereview, RecentPreprintPrereview } from '../Prereview.ts'
import { ListRecentPrereviewIds, RecentPrereviewId } from './ListRecentPrereviewIds.ts'

export type GetFiveMostRecentPrereviews = Effect.Effect<ReadonlyArray<RecentPreprintPrereview | RecentDatasetPrereview>>

export const GetFiveMostRecentPrereviews: Effect.Effect<
  GetFiveMostRecentPrereviews,
  never,
  DatasetReviewQueries | StatefulQueries.StatefulQueries | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))
  const listRecentPrereviewIds = yield* Queries.makeStatefulQuery(ListRecentPrereviewIds)

  return pipe(
    listRecentPrereviewIds(5),
    Effect.andThen(
      Effect.partition(
        RecentPrereviewId.$match({
          PreprintReview: ({ id }) => getRecentPreprintPrereview(id),
          DatasetReview: ({ id }) => getRecentDatasetPrereview(id),
        }),
        { concurrency: 'unbounded' },
      ),
    ),
    Effect.map(Tuple.get(0)),
    Effect.tapErrorTag('UnableToQuery', error =>
      Effect.annotateLogs(Effect.logError('Unable to get the five most recent PREreviews'), { error }),
    ),
    Effect.catchTag('UnableToQuery', () => Effect.succeed(Array.empty())),
    Effect.provideContext(context),
    Effect.withSpan('Prereviews.getFiveMostRecentPrereviews'),
  )
})

const getRecentPreprintPrereview = flow(
  PreprintReviews.getPublishedPreprintReview,
  Effect.map(
    (review: PublishedPreprintReview) =>
      new RecentPreprintPrereview({
        id: review.id,
        club: review.club,
        reviewers: {
          named: Array.map(
            review.authors.named,
            matchPersona({ onPublic: Struct.get('displayName'), onPseudonym: Struct.get('pseudonym') }),
          ),
          anonymous: review.authors.anonymous,
        },
        published:
          review.published instanceof Temporal.Instant
            ? review.published.toZonedDateTimeISO('UTC').toPlainDate()
            : review.published,
        fields: Array.dedupe(Array.map(review.topics, getTopicField)),
        subfields: Array.dedupe(Array.map(review.topics, getTopicSubfield)),
        preprint: review.preprint,
      }),
  ),
)

const getRecentDatasetPrereview = flow(
  DatasetReviewQueries.getPublishedDatasetReview,
  Effect.map(
    datasetReview =>
      new RecentDatasetPrereview({
        author: datasetReview.author,
        otherAuthors: datasetReview.otherAuthors,
        anonymousAuthors: datasetReview.anonymousAuthors,
        club: Option.getOrUndefined(datasetReview.club),
        dataset: Datasets.DatasetTitle.fromDataset(datasetReview.dataset),
        doi: datasetReview.doi,
        id: datasetReview.id,
        published: datasetReview.published,
      }),
  ),
)
