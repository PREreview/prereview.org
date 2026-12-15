import { Array, Effect, Option, pipe, Result } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import { ContactEmailAddresses } from '../../../Domain/ContactEmailAddresses/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderEnterEmailAddressForm, type EnterEmailAddressForm } from './EnterEmailAddressForm.ts'

export const EnterEmailAddressPage: (input: {
  reviewId: Uuid | number
}) => Effect.Effect<Response, never, AuthorInvites | ContactEmailAddresses | Locale | LoggedInUser> = Effect.fn(
  'AuthorInviteFlow.EnterEmailAddressPage',
)(
  function* ({ reviewId }) {
    const authorInvites = yield* AuthorInvites
    const contactEmailAddresses = yield* ContactEmailAddresses
    const locale = yield* Locale
    const user = yield* LoggedInUser

    const contactEmailAddress = yield* pipe(
      contactEmailAddresses.getContactEmailAddress(user.orcid),
      Effect.map(Option.some),
      Effect.catchTag('ContactEmailAddressIsNotFound', () => Effect.succeedNone),
    )

    if (Option.isSome(contactEmailAddress) && contactEmailAddress.value._tag === 'VerifiedContactEmailAddress') {
      return RedirectResponse({ location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }) })
    }

    const acceptedInvitations = yield* authorInvites.getAcceptedInvitations({ reviewId, orcidId: user.orcid })

    const invitedEmailAddresses = pipe(
      Array.flatMap(acceptedInvitations, ({ invitationId, emailAddress }) =>
        Option.match(emailAddress, { onNone: () => [], onSome: emailAddress => [{ invitationId, emailAddress }] }),
      ),
      Array.dedupeWith((a, b) => a.emailAddress === b.emailAddress),
    )

    const form: EnterEmailAddressForm = Option.match(contactEmailAddress, {
      onNone: () => ({ useInvitedAddress: Result.succeed(undefined), otherEmailAddress: Result.succeed(undefined) }),
      onSome: contactEmailAddress => ({
        useInvitedAddress: Result.succeed('no'),
        otherEmailAddress: Result.succeed(contactEmailAddress.value),
      }),
    })

    return renderEnterEmailAddressForm({ form, reviewId, invitedEmailAddresses, locale })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    UnableToQuery: () => HavingProblemsPage,
  }),
)
