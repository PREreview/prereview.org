import { Effect } from 'effect'
import { Locale } from '../../../Context.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, type PageResponse, type StreamlinePageResponse } from '../../Response/index.ts'
import { PublishedPage as MakeResponse } from './PublishedPage.ts'

export const PublishedPage: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequests | Locale
> = Effect.fn('RequestAReviewFlow.PublishedPage')(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const hasBeenPublished = yield* ReviewRequests.ReviewRequests.hasReviewRequestBeenPublished({
      reviewRequestId,
      requesterId: user.orcid,
    })

    if (!hasBeenPublished) {
      return yield* PageNotFound
    }

    return MakeResponse(locale, reviewRequestId)
  },
  (error, { reviewRequestId }) =>
    Effect.catchTags(error, {
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
    }),
)
