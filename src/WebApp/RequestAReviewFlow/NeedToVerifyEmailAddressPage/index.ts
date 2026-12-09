import { Effect, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, RedirectResponse, type Response } from '../../Response/index.ts'
import { renderNeedToVerifyEmailAddressPage } from './NeedToVerifyEmailAddressPage.ts'

export const NeedToVerifyEmailAddressPage: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<Response, never, Locale | ReviewRequests.ReviewRequests> = Effect.fn(
  'RequestAReviewFlow.NeedToVerifyEmailAddressPage',
)(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const contactAddress = yield* ReviewRequests.ReviewRequests.getContactAddressForAReviewRequest({
      reviewRequestId,
      requesterId: user.orcid,
    })

    return Match.valueTags(contactAddress, {
      VerifiedContactAddress: () =>
        RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) }),
      UnverifiedContactAddress: contactAddress =>
        renderNeedToVerifyEmailAddressPage({ reviewRequestId, emailAddress: contactAddress.value, locale }),
      NoContactAddress: () =>
        RedirectResponse({ location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }) }),
    })
  },
  (result, { reviewRequestId }) =>
    Effect.catchTags(result, {
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(
          LogInResponse({ location: Routes.RequestAReviewNeedToVerifyEmailAddress.href({ reviewRequestId }) }),
        ),
    }),
)
