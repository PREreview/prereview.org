import { Array, Context, Effect, flow, Match, Option, pipe, Scope, Struct } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import type { EventStore } from '../../Events/index.ts'
import { PreprintReviews, type PublishedPreprintReview } from '../../PreprintReviews/index.ts'
import { matchPersona } from '../../Prereviewers/index.ts'
import { GetPrereviewType } from '../GetPrereviewType/index.ts'
import {
  PrereviewIsNotFound,
  PrereviewIsUnavailable,
  type PrereviewWasRemoved,
  RecentDatasetPrereview,
  RecentPreprintPrereview,
} from '../Prereview.ts'

export type GetPrereviewSummary = (
  id: number | Uuid.Uuid,
) => Effect.Effect<
  RecentPreprintPrereview | RecentDatasetPrereview,
  PrereviewIsNotFound | PrereviewIsUnavailable | PrereviewWasRemoved
>

export const GetPrereviewSummary: Effect.Effect<
  GetPrereviewSummary,
  never,
  DatasetReviewQueries | EventStore.EventStore | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))
  const getPrereviewType = yield* GetPrereviewType

  return id =>
    pipe(
      getPrereviewType(id),
      Effect.andThen(
        Match.valueTags({
          PreprintReview: ({ id }) => getRecentPreprintPrereview(id),
          DatasetReview: ({ id }) => getRecentDatasetPrereview(id),
        }),
      ),
      Effect.catchTag(['UnknownDatasetReview', 'DatasetReviewHasNotBeenPublished'], () => new PrereviewIsNotFound()),
      Effect.catchTag('DatasetReviewIsUnavailable', error => new PrereviewIsUnavailable({ cause: error })),
      Effect.provideContext(context),
      Effect.withSpan('Prereviews.getPrereviewSummary', { attributes: { id } }),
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
