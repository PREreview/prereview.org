import { Array, Context, Effect, flow, Option, pipe, Scope, Struct } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { PreprintReviews, type PublishedPreprintReview } from '../../PreprintReviews/index.ts'
import { matchPersona } from '../../Prereviewers/index.ts'
import { RecentDatasetPrereview, RecentPreprintPrereview } from '../Prereview.ts'
import { ClubPrereviewId, ListClubPrereviewIds } from './ListClubPrereviewIds.ts'
import { PrereviewsAreUnavailable } from './Types.ts'

export type GetPrereviewsForClub = (
  clubId: Uuid.Uuid,
) => Effect.Effect<ReadonlyArray<RecentPreprintPrereview | RecentDatasetPrereview>, PrereviewsAreUnavailable>

export const GetPrereviewsForClub: Effect.Effect<
  GetPrereviewsForClub,
  never,
  DatasetReviewQueries | StatefulQueries.StatefulQueries | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))
  const listClubPrereviewIds = yield* Queries.makeStatefulQuery(ListClubPrereviewIds)

  return (clubId: Uuid.Uuid) =>
    pipe(
      listClubPrereviewIds(clubId),
      Effect.andThen(
        Effect.forEach(
          ClubPrereviewId.$match({
            PreprintReview: ({ id }) => getRecentPreprintPrereview(id),
            DatasetReview: ({ id }) => getRecentDatasetPrereview(id),
          }),
          { concurrency: 'unbounded' },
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
        Effect.annotateLogs(Effect.logError('Unable to get PREreviews for a club'), { error: cause }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('Prereviews.getPrereviewsForClub', { attributes: { clubId } }),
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
