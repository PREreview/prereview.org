import { Effect, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import { ContactEmailAddresses } from '../../../Domain/ContactEmailAddresses/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderNeedToVerifyEmailAddressPage } from './NeedToVerifyEmailAddressPage.ts'

export const NeedToVerifyEmailAddressPage: (input: {
  reviewId: Uuid | number
}) => Effect.Effect<Response, never, AuthorInvites | ContactEmailAddresses | Locale | LoggedInUser> = Effect.fn(
  'AuthorInviteFlow.NeedToVerifyEmailAddressPage',
)(
  function* ({ reviewId }) {
    const authorInvites = yield* AuthorInvites
    const contactEmailAddresses = yield* ContactEmailAddresses
    const locale = yield* Locale
    const user = yield* LoggedInUser

    yield* authorInvites.getAcceptedInvitations({ reviewId, orcidId: user.orcid })

    const contactEmailAddress = yield* contactEmailAddresses.getContactEmailAddress(user.orcid)

    return Match.valueTags(contactEmailAddress, {
      VerifiedContactEmailAddress: () =>
        RedirectResponse({ location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }) }),
      UnverifiedContactEmailAddress: contactEmailAddress =>
        renderNeedToVerifyEmailAddressPage({ contactEmailAddress, reviewId, locale }),
    })
  },
  (effect, { reviewId }) =>
    Effect.catchTags(effect, {
      ContactEmailAddressIsNotFound: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }) })),
      InvitationNotFound: () => PageNotFound,
      UnableToQuery: () => HavingProblemsPage,
    }),
)
