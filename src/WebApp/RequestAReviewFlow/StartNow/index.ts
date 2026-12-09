import { Effect, Match, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import type { IndeterminatePreprintId } from '../../../Domain/Preprints/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, type PageResponse, RedirectResponse } from '../../Response/index.ts'
import { RouteForCommand } from '../RouteForCommand.ts'
import { CarryOnPage } from './CarryOnPage.ts'

export const StartNow: ({
  preprintId,
}: {
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse,
  never,
  | ReviewRequests.ReviewRequests
  | ReviewRequests.ReviewRequestCommands
  | ReviewRequests.ReviewRequestQueries
  | Preprints.Preprints
  | Locale
  | Uuid.GenerateUuid
> = Effect.fn('RequestAReviewFlow.StartNow')(
  function* ({ preprintId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const preprint = yield* Preprints.getPreprintTitle(preprintId)

    const reviewRequestId = yield* ReviewRequests.findReviewRequestByAPrereviewer({
      requesterId: user.orcid,
      subject: preprint.id,
    })

    return yield* Option.match(reviewRequestId, {
      onNone: Effect.fnUntraced(
        function* () {
          const startedAt = yield* Temporal.currentInstant
          const reviewRequestId = yield* Uuid.v4()

          yield* ReviewRequests.startReviewRequest({
            startedAt,
            subject: preprint.id,
            reviewRequestId,
            requesterId: user.orcid,
          })

          const nextExpectedCommand = yield* ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest({
            reviewRequestId,
          })

          return RedirectResponse({
            location: RouteForCommand(nextExpectedCommand).href({ preprintId: preprint.id, reviewRequestId }),
          })
        },
        Effect.catchTag(['UnknownReviewRequest', 'ReviewRequestHasBeenPublished'], () => HavingProblemsPage),
      ),
      onSome: Match.valueTags({
        PublishedReviewRequest: () =>
          Effect.succeed(
            RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId: preprint.id }) }),
          ),
        ReviewRequestPendingPublication: Effect.fnUntraced(
          function* (reviewRequest) {
            const nextExpectedCommand = yield* ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest({
              reviewRequestId: reviewRequest.id,
            })

            return CarryOnPage(locale, preprint.id, reviewRequest.id, RouteForCommand(nextExpectedCommand))
          },
          Effect.catchTag(['UnknownReviewRequest', 'ReviewRequestHasBeenPublished'], () => HavingProblemsPage),
        ),
      }),
    })
  },
  (error, { preprintId }) =>
    Effect.catchTags(error, {
      PreprintIsNotFound: () => PageNotFound,
      PreprintIsUnavailable: () => HavingProblemsPage,
      ReviewRequestWasAlreadyStarted: () => HavingProblemsPage,
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewStartNow.href({ preprintId }) })),
    }),
)
