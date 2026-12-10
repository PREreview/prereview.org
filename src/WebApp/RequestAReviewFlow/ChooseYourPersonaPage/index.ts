import { Effect, Match } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import {
  getNextExpectedCommandForAUserOnAReviewRequest,
  type ReviewRequestQueries,
  ReviewRequests,
} from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import {
  LogInResponse,
  type PageResponse,
  RedirectResponse,
  type StreamlinePageResponse,
} from '../../Response/index.ts'
import { RouteForCommand } from '../RouteForCommand.ts'
import * as ChooseYourPersonaForm from './ChooseYourPersonaForm.ts'
import { ChooseYourPersonaPage as MakeResponse } from './ChooseYourPersonaPage.ts'

export const ChooseYourPersonaPage: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests | Prereviewers.Prereviewers | Locale
> = Effect.fn('RequestAReviewFlow.ChooseYourPersonaPage')(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const reviewRequest = yield* ReviewRequests.getPersonaChoice({
      reviewRequestId,
      requesterId: user.orcid,
    })

    const { publicPersona, pseudonymPersona } = yield* Effect.all(
      {
        publicPersona: Prereviewers.getPublicPersona(user.orcid),
        pseudonymPersona: Prereviewers.getPseudonymPersona(user.orcid),
      },
      { concurrency: 'unbounded' },
    )

    const form = ChooseYourPersonaForm.fromPersonaChoice(reviewRequest.persona)

    return MakeResponse({
      form,
      reviewRequestId,
      subject: reviewRequest.subject,
      publicPersona,
      pseudonymPersona,
      locale,
    })
  },
  (error, { reviewRequestId }) =>
    Effect.catchTags(error, {
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToGetPersona: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }) })),
    }),
)

export const ChooseYourPersonaSubmission: ({
  body,
  reviewRequestId,
}: {
  body: UrlParams.UrlParams
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests | ReviewRequestQueries | Prereviewers.Prereviewers | Locale
> = Effect.fn('RequestAReviewFlow.ChooseYourPersonaSubmission')(
  function* ({ body, reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const reviewRequest = yield* ReviewRequests.getPersonaChoice({
      reviewRequestId,
      requesterId: user.orcid,
    })

    const form = yield* ChooseYourPersonaForm.fromBody(body)

    return yield* Match.valueTags(form, {
      CompletedForm: Effect.fnUntraced(function* (form: ChooseYourPersonaForm.CompletedForm) {
        yield* ReviewRequests.choosePersona({ persona: form.chooseYourPersona, reviewRequestId })

        const nextExpectedCommand = yield* getNextExpectedCommandForAUserOnAReviewRequest({
          reviewRequestId,
        })

        return RedirectResponse({ location: RouteForCommand(nextExpectedCommand).href({ reviewRequestId }) })
      }),
      InvalidForm: Effect.fnUntraced(function* (form) {
        const { publicPersona, pseudonymPersona } = yield* Effect.all(
          {
            publicPersona: Prereviewers.getPublicPersona(user.orcid),
            pseudonymPersona: Prereviewers.getPseudonymPersona(user.orcid),
          },
          { concurrency: 'unbounded' },
        )

        return MakeResponse({
          form,
          reviewRequestId,
          subject: reviewRequest.subject,
          publicPersona,
          pseudonymPersona,
          locale,
        })
      }),
    })
  },
  (error, { reviewRequestId }) =>
    Effect.catchTags(error, {
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ reviewRequestId }) })),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToGetPersona: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }) })),
    }),
)
