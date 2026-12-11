import { Array, Context, Effect, flow, Option, pipe, Scope, Struct } from 'effect'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import {
  getPreprintReview,
  type PreprintReviews,
  type PrereviewOfAnAvailablePreprint,
  requireAvailablePreprint,
} from '../../PreprintReviews/index.ts'
import { RecentDatasetPrereview, RecentPreprintPrereview, type RecentPrereviews } from '../Prereview.ts'
import { type Input, ListMatchingPrereviewIds, MatchingPrereviewId } from './ListMatchingPrereviewIds.ts'
import { PrereviewsAreUnavailable, PrereviewsPageNotFound } from './Types.ts'

export type SearchPrereviews = (
  input: Input,
) => Effect.Effect<RecentPrereviews, PrereviewsAreUnavailable | PrereviewsPageNotFound>

export const SearchPrereviews: Effect.Effect<
  SearchPrereviews,
  never,
  DatasetReviewQueries | StatefulQueries.StatefulQueries | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))
  const listMatchingPrereviewIds = yield* Queries.makeStatefulQuery(ListMatchingPrereviewIds)

  return (input: Input) =>
    pipe(
      listMatchingPrereviewIds(input),
      Effect.andThen(({ currentPage, totalPages, ids }) =>
        pipe(
          Effect.forEach(
            ids,
            MatchingPrereviewId.$match({
              PreprintReview: ({ id }) => getRecentPreprintPrereview(id),
              DatasetReview: ({ id }) => getRecentDatasetPrereview(id),
            }),
            { concurrency: 'unbounded' },
          ),
          Effect.map(
            recentPrereviews =>
              ({
                currentPage,
                totalPages,
                ...Struct.pick(input, ['field', 'language']),
                recentPrereviews,
              }) satisfies RecentPrereviews,
          ),
        ),
      ),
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
      Effect.tapErrorTag('PrereviewsAreUnavailable', ({ cause }) =>
        Effect.annotateLogs(Effect.logError('Unable to search PREreviews'), { error: cause }),
      ),
      Effect.catchTag('PageNotFound', error => new PrereviewsPageNotFound({ cause: error })),
      Effect.provideContext(context),
      Effect.withSpan('Prereviews.searchPrereviews'),
    )
})

const getRecentPreprintPrereview = flow(
  getPreprintReview,
  Effect.flatMap(requireAvailablePreprint),
  Effect.map(
    (prereview: PrereviewOfAnAvailablePreprint) =>
      new RecentPreprintPrereview({
        id: prereview.id,
        club: prereview.club,
        reviewers: {
          named: Array.map(prereview.authors.named, Struct.get('name')),
          anonymous: prereview.authors.anonymous,
        },
        published: prereview.published,
        fields: Array.dedupe(Array.map(prereview.topics ?? [], getTopicField)),
        subfields: Array.dedupe(Array.map(prereview.topics ?? [], getTopicSubfield)),
        preprint: {
          id: prereview.preprint.id,
          language: prereview.preprint.language,
          title: prereview.preprint.title,
        },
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
