import { Effect, Match } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import { Prereviewers } from '../../../Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, RedirectResponse, type Response } from '../../Response/index.ts'
import * as ReceiveNotificationsForm from './ReceiveNotificationsForm.ts'
import { renderReceiveNotificationsPage } from './ReceiveNotificationsPage.ts'

export const ReceiveNotificationsPage: (input: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<Response, never, Locale | ReviewRequests.ReviewRequests> = Effect.fn(
  'RequestAReviewFlow.ReceiveNotificationsPage',
)(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const { needsADecision, subjectType } =
      yield* ReviewRequests.ReviewRequests.doesAReviewRequestNeedADecisionOnReviewNotifications({
        reviewRequestId,
        requesterId: user.orcid,
      })

    if (!needsADecision) {
      return RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })
    }

    return renderReceiveNotificationsPage({
      form: new ReceiveNotificationsForm.EmptyForm(),
      locale,
      reviewRequestId,
      subjectType,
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
          LogInResponse({ location: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }) }),
        ),
    }),
)

export const ReceiveNotificationsSubmission: (input: {
  body: UrlParams.UrlParams
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<Response, never, Locale | Prereviewers | ReviewRequests.ReviewRequests> = Effect.fn(
  'RequestAReviewFlow.ReceiveNotificationsSubmission',
)(
  function* ({ body, reviewRequestId }) {
    const prereviewers = yield* Prereviewers
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const { needsADecision, subjectType } =
      yield* ReviewRequests.ReviewRequests.doesAReviewRequestNeedADecisionOnReviewNotifications({
        reviewRequestId,
        requesterId: user.orcid,
      })

    if (!needsADecision) {
      return RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })
    }

    const form = ReceiveNotificationsForm.fromBody(body)

    return yield* Match.valueTags(form, {
      CompletedForm: Effect.fnUntraced(function* (form: ReceiveNotificationsForm.CompletedForm) {
        if (form.receiveNotifications === 'yes') {
          yield* prereviewers.optInToNotificationsForReviewsPublishedInResponseToRequests(user.orcid)
        } else {
          yield* prereviewers.optOutOfNotificationsForReviewsPublishedInResponseToRequests(user.orcid)
        }

        return RedirectResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })
      }),
      InvalidForm: (form: ReceiveNotificationsForm.InvalidForm) =>
        Effect.succeed(renderReceiveNotificationsPage({ reviewRequestId, form, locale, subjectType })),
    })
  },
  (result, { reviewRequestId }) =>
    Effect.catchTags(result, {
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnknownPrereviewer: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(
          LogInResponse({ location: Routes.RequestAReviewReceiveNotifications.href({ reviewRequestId }) }),
        ),
    }),
)
