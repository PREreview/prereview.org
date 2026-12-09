import { Effect, Match, Schema } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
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

const isDatasetId = Schema.is(Datasets.DatasetId)

const isPreprintId = Schema.is(Preprints.IndeterminatePreprintId)

// Until the published page uses the review request ID, it needs the preprint ID.
const showPublished = ({ subject }: ReviewRequests.ReviewRequestHasBeenPublished) =>
  Match.value(subject).pipe(
    Match.when(isPreprintId, preprintId =>
      Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId }) })),
    ),
    Match.orElse(() => HavingProblemsPage),
  )

export const ChooseYourPersonaPage: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequests | Prereviewers.Prereviewers | Locale
> = Effect.fn('RequestAReviewFlow.ChooseYourPersonaPage')(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const reviewRequest = yield* ReviewRequests.ReviewRequests.getPersonaChoice({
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
      ReviewRequestHasBeenPublished: showPublished,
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
  | ReviewRequests.ReviewRequests
  | ReviewRequests.ReviewRequestCommands
  | ReviewRequests.ReviewRequestQueries
  | Prereviewers.Prereviewers
  | Locale
> = Effect.fn('RequestAReviewFlow.ChooseYourPersonaSubmission')(
  function* ({ body, reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const reviewRequest = yield* ReviewRequests.ReviewRequests.getPersonaChoice({
      reviewRequestId,
      requesterId: user.orcid,
    })

    const form = yield* ChooseYourPersonaForm.fromBody(body)

    return yield* Match.valueTags(form, {
      CompletedForm: Effect.fnUntraced(function* (form: ChooseYourPersonaForm.CompletedForm) {
        yield* Effect.catchTag(
          ReviewRequests.choosePersona({ persona: form.chooseYourPersona, reviewRequestId }),
          'ReviewRequestHasBeenPublished',
          () => new ReviewRequests.ReviewRequestHasBeenPublished({ subject: reviewRequest.subject }),
        )

        const nextExpectedCommand = yield* ReviewRequests.getNextExpectedCommandForAUserOnAReviewRequest({
          reviewRequestId,
        })

        // Until the other pages use the review request ID, they need the preprint ID.
        return yield* Match.value(reviewRequest.subject).pipe(
          Match.when(isPreprintId, preprintId =>
            Effect.succeed(
              RedirectResponse({
                location: RouteForCommand(nextExpectedCommand).href({ preprintId, reviewRequestId }),
              }),
            ),
          ),
          Match.when(isDatasetId, () => HavingProblemsPage),
          Match.exhaustive,
        )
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
      ReviewRequestHasBeenPublished: showPublished,
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToGetPersona: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }) })),
    }),
)
