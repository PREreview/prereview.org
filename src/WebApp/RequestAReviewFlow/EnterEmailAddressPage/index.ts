import { Effect, Match, Schema } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import { ContactEmailAddresses } from '../../../Domain/ContactEmailAddresses/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, RedirectResponse, type Response } from '../../Response/index.ts'
import * as EnterEmailAddressForm from './EnterEmailAddressForm.ts'
import { renderEnterEmailAddressPage } from './EnterEmailAddressPage.ts'

export const EnterEmailAddressPage: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<Response, never, Locale | ReviewRequests.ReviewRequests> = Effect.fn(
  'RequestAReviewFlow.EnterEmailAddressPage',
)(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const contactAddress = yield* ReviewRequests.ReviewRequests.getContactAddressForAReviewRequest({
      reviewRequestId,
      requesterId: user.orcid,
    })

    if (contactAddress._tag === 'VerifiedContactAddress') {
      return RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })
    }

    const form = EnterEmailAddressForm.fromContactAddress(contactAddress)

    return renderEnterEmailAddressPage({ reviewRequestId, form, locale })
  },
  (result, { reviewRequestId }) =>
    Effect.catchTags(result, {
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }) })),
    }),
)

export const EnterEmailAddressSubmission: ({
  body,
  reviewRequestId,
}: {
  body: UrlParams.UrlParams
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<Response, never, ContactEmailAddresses | Locale | ReviewRequests.ReviewRequests> = Effect.fn(
  'RequestAReviewFlow.EnterEmailAddressSubmission',
)(
  function* ({ body, reviewRequestId }) {
    const contactEmailAddresses = yield* ContactEmailAddresses
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const contactAddress = yield* ReviewRequests.ReviewRequests.getContactAddressForAReviewRequest({
      reviewRequestId,
      requesterId: user.orcid,
    })

    if (contactAddress._tag === 'VerifiedContactAddress') {
      return RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })
    }

    const form = EnterEmailAddressForm.fromBody(body)

    return yield* Match.valueTags(form, {
      CompletedForm: Effect.fnUntraced(function* (form: EnterEmailAddressForm.CompletedForm) {
        yield* contactEmailAddresses.startVerificationOfContactEmailAddress({
          orcidId: user.orcid,
          emailAddress: form.emailAddress,
          resumeAt: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }),
        })

        // Until the next page uses the review request ID, it needs the preprint ID.
        const { subject } = yield* ReviewRequests.ReviewRequests.getPersonaChoice({
          reviewRequestId,
          requesterId: user.orcid,
        })

        if (!isPreprintId(subject)) {
          return yield* HavingProblemsPage
        }

        return RedirectResponse({
          location: Routes.RequestAReviewNeedToVerifyEmailAddress.href({ preprintId: subject }),
        })
      }),
      InvalidForm: (form: EnterEmailAddressForm.InvalidForm) =>
        Effect.succeed(renderEnterEmailAddressPage({ reviewRequestId, form, locale })),
    })
  },
  (result, { reviewRequestId }) =>
    Effect.catchTags(result, {
      ContactEmailAddressHasAlreadyBeenVerified: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })),
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewEnterEmailAddress.href({ reviewRequestId }) })),
    }),
)

const isPreprintId = Schema.is(Preprints.IndeterminatePreprintId)
