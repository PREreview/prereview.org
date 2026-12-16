import { Array, Context, Effect, flow, Option, pipe, Result, Scope, Struct } from 'effect'
import { Temporal } from '../../../types/index.ts'
import * as ProfileId from '../../../types/profile-id.ts'
import { getTopicField, getTopicSubfield } from '../../../types/Topic.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import { Queries, type StatefulQueries } from '../../Events/index.ts'
import { PreprintReviews, type PublishedPreprintReview } from '../../PreprintReviews/index.ts'
import { matchPersona, Prereviewers } from '../../Prereviewers/index.ts'
import { RecentDatasetPrereview, RecentPreprintPrereview } from '../Prereview.ts'
import { type Input, ListProfilePrereviewIds, ProfilePrereviewId } from './ListProfilePrereviewIds.ts'
import { PrereviewsAreUnavailable } from './Types.ts'

export type GetPrereviewsForProfile = (
  profile: ProfileId.ProfileId,
) => Effect.Effect<ReadonlyArray<RecentPreprintPrereview | RecentDatasetPrereview>, PrereviewsAreUnavailable>

export const GetPrereviewsForProfile: Effect.Effect<
  GetPrereviewsForProfile,
  never,
  DatasetReviewQueries | StatefulQueries.StatefulQueries | PreprintReviews | Prereviewers
> = Effect.gen(function* () {
  const context = yield* Effect.map(
    Effect.context<DatasetReviewQueries | PreprintReviews | Prereviewers>(),
    Context.omit(Scope.Scope),
  )
  const listProfilePrereviewIds = yield* Queries.makeStatefulQuery(ListProfilePrereviewIds)

  return (profile: ProfileId.ProfileId) =>
    pipe(
      toInput(profile),
      Effect.andThen(
        Option.match({
          onNone: () => Effect.succeed(Array.empty()),
          onSome: listProfilePrereviewIds,
        }),
      ),
      Effect.andThen(
        Effect.forEach(
          ProfilePrereviewId.$match({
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
        Effect.annotateLogs(Effect.logError('Unable to get PREreviews for a profile'), { error: cause }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('Prereviews.getPrereviewsForProfile', { attributes: { profile } }),
    )
})

const toInput = ProfileId.match({
  onOrcid: ({ orcid }) => Effect.succeedSome<Input>({ orcidId: orcid, persona: 'public' }),
  onPseudonym: ({ pseudonym }) =>
    pipe(
      Prereviewers.getOrcidIdFromPseudonym(pseudonym),
      Effect.map(
        flow(
          Result.getSuccess,
          Option.map((orcidId): Input => ({ orcidId, persona: 'pseudonym' })),
        ),
      ),
    ),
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
