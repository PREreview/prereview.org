import { Effect, Option } from 'effect'
import { Locale } from '../../Context.ts'
import { Clubs } from '../../Domain/Clubs/index.ts'
import * as DatasetReviews from '../../Domain/DatasetReviews/index.ts'
import * as Datasets from '../../Domain/Datasets/index.ts'
import * as Prereviewers from '../../Domain/Prereviewers/index.ts'
import { ReviewRequests } from '../../Domain/ReviewRequests/index.ts'
import { HavingProblemsPage } from '../HavingProblemsPage/index.ts'
import { PageNotFound } from '../PageNotFound/index.ts'
import { createDatasetReviewsPage } from './DatasetReviewsPage.ts'

export const DatasetReviewsPage = Effect.fn('DatasetReviewsPage')(
  function* ({ datasetId }: { datasetId: Datasets.DatasetId }) {
    const clubs = yield* Clubs
    const locale = yield* Locale

    const { dataset, datasetReviews, hasAReviewRequest } = yield* Effect.all(
      {
        dataset: Datasets.getDataset(datasetId),
        hasAReviewRequest: ReviewRequests.doesADatasetHaveAReviewRequest(datasetId),
        datasetReviews: Effect.andThen(
          DatasetReviews.findPublishedReviewsForADataset(datasetId),
          Effect.forEach(
            Effect.fnUntraced(function* (datasetReviewId) {
              const datasetReview = yield* DatasetReviews.getPublishedReview(datasetReviewId)

              const { author, otherAuthors, club } = yield* Effect.all(
                {
                  author: Prereviewers.getPersona(datasetReview.author),
                  otherAuthors: Effect.forEach(datasetReview.otherAuthors ?? [], Prereviewers.getPersona, {
                    concurrency: 'unbounded',
                  }),
                  club: Effect.transposeOption(Option.map(datasetReview.clubId, clubs.getClubName)),
                },
                { concurrency: 'unbounded' },
              )

              return {
                ...datasetReview,
                otherAuthors,
                anonymousAuthors: datasetReview.anonymousAuthors ?? 0,
                author,
                club,
              }
            }),
            { concurrency: 'unbounded' },
          ),
        ),
      },
      { concurrency: 'unbounded' },
    )

    return createDatasetReviewsPage({ dataset, datasetReviews, hasAReviewRequest, locale })
  },
  Effect.catchTags({
    ClubNotFound: () => HavingProblemsPage,
    DatasetIsNotFound: () => PageNotFound,
    DatasetIsUnavailable: () => HavingProblemsPage,
    DatasetReviewHasNotBeenPublished: () => HavingProblemsPage,
    ReviewRequestsAreUnavailable: () => HavingProblemsPage,
    UnableToGetPersona: () => HavingProblemsPage,
    UnableToQuery: () => HavingProblemsPage,
    UnknownDatasetReview: () => HavingProblemsPage,
  }),
)
