import { Effect, Match, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, type PageResponse, RedirectResponse } from '../../Response/index.ts'
import { RouteForCommand } from '../RouteForCommand.ts'
import { CarryOnPage } from './CarryOnPage.ts'

export const StartNowForADataset: ({
  datasetId,
}: {
  datasetId: Datasets.DatasetId
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse,
  never,
  | ReviewRequests.ReviewRequests
  | ReviewRequests.ReviewRequestCommands
  | ReviewRequests.ReviewRequestQueries
  | Datasets.Datasets
  | Locale
  | Uuid.GenerateUuid
> = Effect.fn('RequestAReviewFlow.StartNowForADataset')(
  function* ({ datasetId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const dataset = yield* Datasets.getDatasetTitle(datasetId)

    const reviewRequest = yield* ReviewRequests.findReviewRequestByAPrereviewer({
      requesterId: user.orcid,
      subject: dataset.id,
    })

    return yield* Option.match(reviewRequest, {
      onNone: Effect.fnUntraced(
        function* () {
          const startedAt = yield* Temporal.currentInstant
          const reviewRequestId = yield* Uuid.v4()

          yield* ReviewRequests.startReviewRequest({
            startedAt,
            subject: dataset.id,
            reviewRequestId,
            requesterId: user.orcid,
          })

          const nextExpectedCommand = yield* ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest({
            reviewRequestId,
          })

          return RedirectResponse({ location: RouteForCommand(nextExpectedCommand).href({ reviewRequestId }) })
        },
        Effect.catchTag(['UnknownReviewRequest', 'ReviewRequestHasBeenPublished'], () => HavingProblemsPage),
      ),
      onSome: Match.valueTags({
        PublishedReviewRequest: ({ id }) =>
          Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId: id }) })),
        ReviewRequestPendingPublication: Effect.fnUntraced(
          function* (reviewRequest) {
            const nextExpectedCommand = yield* ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest({
              reviewRequestId: reviewRequest.id,
            })

            return CarryOnPage(locale, dataset.id, reviewRequest.id, RouteForCommand(nextExpectedCommand))
          },
          Effect.catchTag(['UnknownReviewRequest', 'ReviewRequestHasBeenPublished'], () => HavingProblemsPage),
        ),
      }),
    })
  },
  (error, { datasetId }) =>
    Effect.catchTags(error, {
      DatasetIsNotFound: () => PageNotFound,
      DatasetIsUnavailable: () => HavingProblemsPage,
      ReviewRequestWasAlreadyStarted: () => HavingProblemsPage,
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewStartNowForADataset.href({ datasetId }) })),
    }),
)
