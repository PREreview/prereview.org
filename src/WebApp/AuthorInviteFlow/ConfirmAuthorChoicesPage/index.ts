import { Effect, pipe } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import { ContactEmailAddresses } from '../../../Domain/ContactEmailAddresses/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal } from '../../../types/index.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderConfirmAuthorChoicesPage } from './ConfirmAuthorChoicesPage.ts'

export const ConfirmAuthorChoicesPage: (input: {
  reviewId: Uuid | number
}) => Effect.Effect<
  Response,
  never,
  Locale | LoggedInUser | Prereviewers.Prereviewers | AuthorInvites | ContactEmailAddresses
> = Effect.fn('AuthorInviteFlow.ConfirmAuthorChoicesPage')(
  function* ({ reviewId }) {
    const authorInvites = yield* AuthorInvites
    const locale = yield* Locale
    const user = yield* LoggedInUser

    const choices = yield* authorInvites.getAuthorChoicesToConfirm({ reviewId, orcidId: user.orcid })

    if (!(yield* hasAVerifiedContactAddress(user.orcid))) {
      return RedirectResponse({ location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }) })
    }

    const persona = yield* Prereviewers.getPersona({ orcidId: user.orcid, persona: choices.persona })

    return renderConfirmAuthorChoicesPage({ reviewId, persona, locale })
  },
  (effect, { reviewId }) =>
    Effect.catchTags(effect, {
      ChoicesHaveBeenConfirmed: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInvitePublished.href({ reviewId }) })),
      PersonaHasNotBeenChosen: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInviteChooseYourPersona.href({ reviewId }) })),
      PrereviewerIsNotListedOnTheReview: () => PageNotFound,
      UnableToGetPersona: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
    }),
)

export const ConfirmAuthorChoicesSubmission: (input: {
  reviewId: Uuid | number
}) => Effect.Effect<Response, never, Locale | LoggedInUser | AuthorInvites | ContactEmailAddresses> = Effect.fn(
  'AuthorInviteFlow.ConfirmAuthorChoicesSubmission',
)(
  function* ({ reviewId }) {
    const authorInvites = yield* AuthorInvites
    const user = yield* LoggedInUser
    const confirmedAt = yield* Temporal.currentInstant

    if (!(yield* hasAVerifiedContactAddress(user.orcid))) {
      return RedirectResponse({ location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }) })
    }

    yield* authorInvites.confirmAuthorChoices({ orcidId: user.orcid, reviewId, confirmedAt })

    return RedirectResponse({ location: Routes.AuthorInvitePublished.href({ reviewId }) })
  },
  (effect, { reviewId }) =>
    Effect.catchTags(effect, {
      ChoicesCannotBeChanged: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInvitePublished.href({ reviewId }) })),
      ChoicesDoNotNeedToBeConfirmed: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
    }),
)

const hasAVerifiedContactAddress = (orcidId: OrcidId) =>
  pipe(
    ContactEmailAddresses.use(contactEmailAddresses => contactEmailAddresses.getContactEmailAddress(orcidId)),
    Effect.map(contactEmailAddress => contactEmailAddress._tag === 'VerifiedContactEmailAddress'),
    Effect.catchTag('ContactEmailAddressIsNotFound', () => Effect.succeed(false)),
  )
