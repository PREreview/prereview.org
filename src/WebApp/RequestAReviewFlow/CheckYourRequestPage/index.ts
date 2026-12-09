import { Array, Effect } from 'effect'
import { Locale } from '../../../Context.ts'
import type { IndeterminatePreprintId } from '../../../Domain/Preprints/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal } from '../../../types/index.ts'
import { EnsureUserIsLoggedIn } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import {
  LogInResponse,
  type PageResponse,
  RedirectResponse,
  type StreamlinePageResponse,
} from '../../Response/index.ts'
import { CheckYourRequestPage as MakeResponse } from './CheckYourRequestPage.ts'
import { FailureMessage } from './FailureMessage.ts'

export const CheckYourRequestPage: ({
  preprintId,
}: {
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequestQueries | Prereviewers.Prereviewers | Preprints.Preprints | Locale
> = Effect.fn('RequestAReviewFlow.CheckYourRequestPage')(
  function* ({ preprintId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const preprint = yield* Preprints.getPreprintTitle(preprintId)

    const reviewRequest = yield* ReviewRequests.getReviewRequestReadyToBePublished({
      requesterId: user.orcid,
      preprintId: preprint.id,
    }).pipe(
      Effect.bind('persona', ({ personaChoice }) =>
        Prereviewers.getPersona({ orcidId: user.orcid, persona: personaChoice }),
      ),
    )

    return MakeResponse({ preprint: preprint.id, reviewRequest, locale })
  },
  (error, { preprintId }) =>
    Effect.catchTags(error, {
      PreprintIsNotFound: () => PageNotFound,
      PreprintIsUnavailable: () => HavingProblemsPage,
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId }) })),
      ReviewRequestNotReadyToBePublished: error =>
        Effect.succeed(
          RedirectResponse({ location: routeForMissing[Array.headNonEmpty(error.missing)].href({ preprintId }) }),
        ),
      UnableToGetPersona: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }) })),
    }),
)

export const CheckYourRequestSubmission: ({
  preprintId,
}: {
  preprintId: IndeterminatePreprintId
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequestCommands | ReviewRequests.ReviewRequestQueries | Preprints.Preprints | Locale
> = Effect.fn('RequestAReviewFlow.CheckYourRequestSubmission')(
  function* ({ preprintId }) {
    const user = yield* EnsureUserIsLoggedIn

    const preprint = yield* Preprints.getPreprintTitle(preprintId)

    const { reviewRequestId } = yield* ReviewRequests.getReviewRequestReadyToBePublished({
      requesterId: user.orcid,
      preprintId: preprint.id,
    })

    const publishedAt = yield* Temporal.currentInstant

    yield* ReviewRequests.publishReviewRequest({ publishedAt, reviewRequestId })

    return RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId: preprint.id }) })
  },
  (error, { preprintId }) =>
    Effect.catchTags(error, {
      PreprintIsNotFound: () => PageNotFound,
      PreprintIsUnavailable: () => Locale.useSync(FailureMessage),
      ReviewRequestHasBeenPublished: () =>
        Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId }) })),
      ReviewRequestNotReadyToBePublished: error =>
        Effect.succeed(
          RedirectResponse({ location: routeForMissing[Array.headNonEmpty(error.missing)].href({ preprintId }) }),
        ),
      UnableToHandleCommand: () => Locale.useSync(FailureMessage),
      UnableToQuery: () => Locale.useSync(FailureMessage),
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewOfThisPreprint.href({ preprintId }) })),
    }),
)

// Until this page uses the review request ID, go through the redirect in LegacyRouter.
const ChooseYourPersonaByPreprintId = {
  href: ({ preprintId }: { preprintId: Preprints.IndeterminatePreprintId }) =>
    `${Routes.RequestAReviewOfThisPreprint.href({ preprintId })}/choose-name` as const,
}

const routeForMissing = {
  ContactAddressVerified: Routes.RequestAReviewEnterEmailAddress,
  DecisionOnReviewNotifications: Routes.RequestAReviewReceiveNotifications,
  PersonaForAReviewRequestWasChosen: ChooseYourPersonaByPreprintId,
} satisfies Record<
  ReviewRequests.ReviewRequestNotReadyToBePublished['missing'][number],
  Pick<Routes.Route<{ preprintId: Preprints.IndeterminatePreprintId }>, 'href'>
>
