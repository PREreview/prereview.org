import { Array, Effect, Match, Schema } from 'effect'
import { Locale } from '../../../Context.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import * as ReviewRequests from '../../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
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
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequests | Prereviewers.Prereviewers | Locale
> = Effect.fn('RequestAReviewFlow.CheckYourRequestPage')(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn
    const locale = yield* Locale

    const reviewRequest = yield* ReviewRequests.ReviewRequests.getReviewRequestReadyToBePublished({
      reviewRequestId,
      requesterId: user.orcid,
    })

    const persona = yield* Prereviewers.getPersona({ orcidId: user.orcid, persona: reviewRequest.persona })

    return MakeResponse({ reviewRequest: { reviewRequestId, persona }, locale })
  },
  (error, { reviewRequestId }) =>
    Effect.catchTags(error, {
      ReviewRequestHasBeenPublished: showPublished,
      ReviewRequestNotReadyToBePublished: error => showMissing(reviewRequestId, error),
      ReviewRequestsAreUnavailable: () => HavingProblemsPage,
      UnableToGetPersona: () => HavingProblemsPage,
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })),
    }),
)

export const CheckYourRequestSubmission: ({
  reviewRequestId,
}: {
  reviewRequestId: Uuid.Uuid
}) => Effect.Effect<
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse,
  never,
  ReviewRequests.ReviewRequests | ReviewRequests.ReviewRequestCommands | Locale
> = Effect.fn('RequestAReviewFlow.CheckYourRequestSubmission')(
  function* ({ reviewRequestId }) {
    const user = yield* EnsureUserIsLoggedIn

    const { subject } = yield* ReviewRequests.ReviewRequests.getReviewRequestReadyToBePublished({
      reviewRequestId,
      requesterId: user.orcid,
    })

    const publishedAt = yield* Temporal.currentInstant

    yield* ReviewRequests.publishReviewRequest({ publishedAt, reviewRequestId })

    return yield* showPublished({ subject })
  },
  (error, { reviewRequestId }) =>
    Effect.catchTags(error, {
      ReviewRequestHasBeenPublished: showPublished,
      ReviewRequestNotReadyToBePublished: error => showMissing(reviewRequestId, error),
      ReviewRequestsAreUnavailable: () => Locale.useSync(FailureMessage),
      UnableToHandleCommand: () => Locale.useSync(FailureMessage),
      UnknownReviewRequest: () => PageNotFound,
      UserIsNotLoggedIn: () =>
        Effect.succeed(LogInResponse({ location: Routes.RequestAReviewCheckYourRequest.href({ reviewRequestId }) })),
    }),
)

const isPreprintId = Schema.is(Preprints.IndeterminatePreprintId)

// Until the published page uses the review request ID, it needs the preprint ID.
const showPublished = ({ subject }: Pick<ReviewRequests.ReviewRequestHasBeenPublished, 'subject'>) =>
  Match.value(subject).pipe(
    Match.when(isPreprintId, preprintId =>
      Effect.succeed(RedirectResponse({ location: Routes.RequestAReviewPublished.href({ preprintId }) })),
    ),
    Match.orElse(() => HavingProblemsPage),
  )

const showMissing = Effect.fnUntraced(
  function* (reviewRequestId: Uuid.Uuid, { missing }: ReviewRequests.ReviewRequestNotReadyToBePublished) {
    const firstMissing = Array.headNonEmpty(missing)

    if (firstMissing === 'PersonaForAReviewRequestWasChosen') {
      return RedirectResponse({ location: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }) })
    }

    // Until these pages use the review request ID, they need the preprint ID.
    const user = yield* EnsureUserIsLoggedIn

    const { subject } = yield* ReviewRequests.ReviewRequests.getPersonaChoice({
      reviewRequestId,
      requesterId: user.orcid,
    })

    if (!isPreprintId(subject)) {
      return yield* HavingProblemsPage
    }

    return RedirectResponse({ location: routeForMissing[firstMissing].href({ preprintId: subject }) })
  },
  Effect.catchTags({
    ReviewRequestHasBeenPublished: showPublished,
    ReviewRequestsAreUnavailable: () => HavingProblemsPage,
    UnknownReviewRequest: () => PageNotFound,
    UserIsNotLoggedIn: () => HavingProblemsPage,
  }),
)

const routeForMissing = {
  ContactAddressVerified: Routes.RequestAReviewEnterEmailAddress,
  DecisionOnReviewNotifications: Routes.RequestAReviewReceiveNotifications,
} satisfies Record<
  Exclude<ReviewRequests.ReviewRequestNotReadyToBePublished['missing'][number], 'PersonaForAReviewRequestWasChosen'>,
  Routes.Route<{ preprintId: Preprints.IndeterminatePreprintId }>
>
