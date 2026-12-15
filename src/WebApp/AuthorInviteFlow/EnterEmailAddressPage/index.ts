import { Array, Effect, Match, Option, pipe, Result } from 'effect'
import type { UrlParams } from 'effect/http'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import { ContactEmailAddresses } from '../../../Domain/ContactEmailAddresses/index.ts'
import * as Routes from '../../../routes.ts'
import type { EmailAddress } from '../../../types/EmailAddress.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import * as EnterEmailAddressForm from './EnterEmailAddressForm.ts'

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

    const invitedEmailAddresses = getInvitedEmailAddresses(
      yield* authorInvites.getAcceptedInvitations({ reviewId, orcidId: user.orcid }),
    )

    const form: EnterEmailAddressForm.EnterEmailAddressForm = Option.match(contactEmailAddress, {
      onNone: () => ({ useInvitedAddress: Result.succeed(undefined), otherEmailAddress: Result.succeed(undefined) }),
      onSome: contactEmailAddress => ({
        useInvitedAddress: Result.succeed('no'),
        otherEmailAddress: Result.succeed(contactEmailAddress.value),
      }),
    })

    return EnterEmailAddressForm.renderEnterEmailAddressForm({ form, reviewId, invitedEmailAddresses, locale })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    UnableToQuery: () => HavingProblemsPage,
  }),
)

export const EnterEmailAddressSubmission: (input: {
  body: UrlParams.UrlParams
  reviewId: Uuid | number
}) => Effect.Effect<Response, never, AuthorInvites | ContactEmailAddresses | Locale | LoggedInUser> = Effect.fn(
  'AuthorInviteFlow.EnterEmailAddressSubmission',
)(
  function* ({ body, reviewId }) {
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

    const invitedEmailAddresses = getInvitedEmailAddresses(
      yield* authorInvites.getAcceptedInvitations({ reviewId, orcidId: user.orcid }),
    )

    const form = EnterEmailAddressForm.fromBody(body, {
      hasInvitedAddresses: Array.isReadonlyArrayNonEmpty(invitedEmailAddresses),
    })

    return yield* Match.valueTags(form, {
      UseInvitedAddress: Effect.fnUntraced(function* ({ invitationId }) {
        yield* contactEmailAddresses.useAuthorInviteEmailAddress({ orcidId: user.orcid, inviteId: invitationId })

        return RedirectResponse({ location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }) })
      }),
      UseOtherAddress: Effect.fnUntraced(function* ({ emailAddress }) {
        yield* contactEmailAddresses.startVerificationOfContactEmailAddress({
          orcidId: user.orcid,
          emailAddress,
          resumeAt: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })

        return RedirectResponse({ location: Routes.AuthorInviteNeedToVerifyEmailAddress.href({ reviewId }) })
      }),
      InvalidForm: form =>
        Effect.succeed(
          EnterEmailAddressForm.renderEnterEmailAddressForm({ form, reviewId, invitedEmailAddresses, locale }),
        ),
    })
  },
  (effect, { reviewId }) =>
    Effect.catchTags(effect, {
      AcceptedInvitationIsNotFound: () => HavingProblemsPage,
      ContactEmailAddressHasAlreadyBeenVerified: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }) })),
      InvitationNotFound: () => PageNotFound,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
    }),
)

const getInvitedEmailAddresses = (
  acceptedInvitations: ReadonlyArray<{ invitationId: Uuid; emailAddress: Option.Option<EmailAddress> }>,
) =>
  pipe(
    Array.flatMap(acceptedInvitations, ({ invitationId, emailAddress }) =>
      Option.match(emailAddress, { onNone: () => [], onSome: emailAddress => [{ invitationId, emailAddress }] }),
    ),
    Array.dedupeWith((a, b) => a.emailAddress === b.emailAddress),
  )
