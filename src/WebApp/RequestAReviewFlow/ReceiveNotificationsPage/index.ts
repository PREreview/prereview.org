import { Effect, Match } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import { type IndeterminatePreprintId, Preprints } from '../../../Domain/Preprints/index.ts'
import { Prereviewers } from '../../../Domain/Prereviewers/index.ts'
import { ReviewRequestQueries } from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { LogInResponse, RedirectResponse, type Response } from '../../Response/index.ts'
import * as ReceiveNotificationsForm from './ReceiveNotificationsForm.ts'
import { renderReceiveNotificationsPage } from './ReceiveNotificationsPage.ts'

export const ReceiveNotificationsPage: (input: {
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<Response, never, Locale | Preprints | ReviewRequestQueries> = Effect.fn(
  'RequestAReviewFlow.ReceiveNotificationsPage',
)(
  function* ({ preprintId }) {
    const preprints = yield* Preprints
    const reviewRequestQueries = yield* ReviewRequestQueries
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const preprint = yield* preprints.getPreprintTitle(preprintId)

    const needADecision = yield* reviewRequestQueries.doesAReviewRequestNeedADecisionOnReviewNotifications({
      requesterId: user.orcid,
      preprintId,
    })

    if (!needADecision) {
      return RedirectResponse({ location: CheckYourRequestByPreprintId.href({ preprintId: preprint.id }) })
    }

    return renderReceiveNotificationsPage({
      form: new ReceiveNotificationsForm.EmptyForm(),
      locale,
      preprintId: preprint.id,
    })
  },
  (result, { preprintId }) =>
    Effect.catchTags(result, {
      PreprintIsNotFound: () => PageNotFound,
      PreprintIsUnavailable: () => HavingProblemsPage,
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: PublishedByPreprintId.href({ preprintId }) })),
      UnableToQuery: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }) })),
    }),
)

export const ReceiveNotificationsSubmission: (input: {
  body: UrlParams.UrlParams
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<Response, never, Locale | Preprints | Prereviewers | ReviewRequestQueries> = Effect.fn(
  'RequestAReviewFlow.ReceiveNotificationsSubmission',
)(
  function* ({ body, preprintId }) {
    const preprints = yield* Preprints
    const reviewRequestQueries = yield* ReviewRequestQueries
    const prereviewers = yield* Prereviewers
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const preprint = yield* preprints.getPreprintTitle(preprintId)

    const needADecision = yield* reviewRequestQueries.doesAReviewRequestNeedADecisionOnReviewNotifications({
      requesterId: user.orcid,
      preprintId,
    })

    if (!needADecision) {
      return RedirectResponse({ location: CheckYourRequestByPreprintId.href({ preprintId: preprint.id }) })
    }

    const form = ReceiveNotificationsForm.fromBody(body)

    return yield* Match.valueTags(form, {
      CompletedForm: Effect.fnUntraced(function* (form: ReceiveNotificationsForm.CompletedForm) {
        if (form.receiveNotifications === 'yes') {
          yield* prereviewers.optInToNotificationsForReviewsPublishedInResponseToRequests(user.orcid)
        } else {
          yield* prereviewers.optOutOfNotificationsForReviewsPublishedInResponseToRequests(user.orcid)
        }

        return RedirectResponse({ location: CheckYourRequestByPreprintId.href({ preprintId: preprint.id }) })
      }),
      InvalidForm: (form: ReceiveNotificationsForm.InvalidForm) =>
        Effect.succeed(renderReceiveNotificationsPage({ preprintId: preprint.id, form, locale })),
    })
  },
  (result, { preprintId }) =>
    Effect.catchTags(result, {
      PreprintIsNotFound: () => PageNotFound,
      PreprintIsUnavailable: () => HavingProblemsPage,
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: PublishedByPreprintId.href({ preprintId }) })),
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UnknownPrereviewer: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }) })),
    }),
)

// Until this page uses the review request ID, go through the redirect in LegacyRouter.
const CheckYourRequestByPreprintId = {
  href: ({ preprintId }: { preprintId: IndeterminatePreprintId }) =>
    `${Routes.RequestAReviewOfThisPreprint.href({ preprintId })}/check-your-request` as const,
}

// Until this page uses the review request ID, go through the redirect in LegacyRouter.
const PublishedByPreprintId = {
  href: ({ preprintId }: { preprintId: IndeterminatePreprintId }) =>
    `${Routes.RequestAReviewOfThisPreprint.href({ preprintId })}/request-published` as const,
}
