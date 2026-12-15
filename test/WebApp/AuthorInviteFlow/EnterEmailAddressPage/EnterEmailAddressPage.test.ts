import { Effect, Layer, Option } from 'effect'
import { UrlParams } from 'effect/http'
import { Locale } from '../../../../src/Context.ts'
import { InvitationNotFound } from '../../../../src/Domain/AuthorInvites/GetAcceptedInvitations/Query.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import {
  AcceptedInvitationIsNotFound,
  ContactEmailAddresses,
  ContactEmailAddressHasAlreadyBeenVerified,
  ContactEmailAddressIsNotFound,
} from '../../../../src/Domain/ContactEmailAddresses/index.ts'
import * as Commands from '../../../../src/EventSourcing/Commands.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/EnterEmailAddressPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const reviewId = () => fc.oneof(fc.uuid(), fc.integer({ min: 1 }))

const acceptedInvitations = () =>
  fc.nonEmptyArray(
    fc.record({
      invitationId: fc.uuid(),
      emailAddress: fc.oneof(fc.emailAddress().map(Option.some), fc.constant(Option.none())),
    }),
  )

describe('EnterEmailAddressPage', () => {
  it.effect.prop(
    'when there is a verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.verifiedContactEmailAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when there is no verified contact address',
    [
      reviewId(),
      fc.supportedLocale(),
      fc.user(),
      fc.oneof(
        fc.unverifiedContactEmailAddress().map(Effect.succeed),
        fc.constant(new ContactEmailAddressIsNotFound()),
      ),
      acceptedInvitations(),
    ],
    ([reviewId, locale, user, contactEmailAddress, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.OK,
          canonical: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: expect.anything(),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => contactEmailAddress }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when they haven't accepted an invitation",
    [reviewId(), fc.supportedLocale(), fc.user()],
    ([reviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => new InvitationNotFound() }),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => new ContactEmailAddressIsNotFound(),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when the details can't be loaded",
    [
      reviewId(),
      fc.supportedLocale(),
      fc.user(),
      fc.constantFrom<
        Array<[Partial<typeof AuthorInvites.AuthorInvites.Service>, Partial<typeof ContactEmailAddresses.Service>]>
      >(
        [{}, { getContactEmailAddress: () => new Queries.UnableToQuery({}) }],
        [
          { getAcceptedInvitations: () => new Queries.UnableToQuery({}) },
          { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() },
        ],
      ),
    ],
    ([reviewId, locale, user, [authorInvites, contactEmailAddresses]]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, authorInvites),
          Layer.mock(ContactEmailAddresses, contactEmailAddresses),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})

describe('EnterEmailAddressSubmission', () => {
  it.effect.prop(
    'when there is a verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.verifiedContactEmailAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when an invited address is chosen',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.uuid(), fc.emailAddress()],
    ([reviewId, locale, user, invitationId, emailAddress]) =>
      Effect.gen(function* () {
        const useAuthorInviteEmailAddress = vi.fn<
          (typeof ContactEmailAddresses.Service)['useAuthorInviteEmailAddress']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.EnterEmailAddressSubmission({ body: UrlParams.fromInput({ useInvitedAddress: invitationId }), reviewId }),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => new ContactEmailAddressIsNotFound(),
            useAuthorInviteEmailAddress,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
        expect(useAuthorInviteEmailAddress).toHaveBeenCalledWith({ orcidId: user.orcid, inviteId: invitationId })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getAcceptedInvitations: () => Effect.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when another address is entered',
    [reviewId(), fc.supportedLocale(), fc.user(), acceptedInvitations(), fc.emailAddress()],
    ([reviewId, locale, user, invitations, emailAddress]) =>
      Effect.gen(function* () {
        const startVerificationOfContactEmailAddress = vi.fn<
          (typeof ContactEmailAddresses.Service)['startVerificationOfContactEmailAddress']
        >(() => Effect.void)

        const actual = yield* Effect.provide(
          _.EnterEmailAddressSubmission({
            body: UrlParams.fromInput({ useInvitedAddress: 'no', otherEmailAddress: emailAddress }),
            reviewId,
          }),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => new ContactEmailAddressIsNotFound(),
            startVerificationOfContactEmailAddress,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteNeedToVerifyEmailAddress.href({ reviewId }),
        })
        expect(startVerificationOfContactEmailAddress).toHaveBeenCalledWith({
          orcidId: user.orcid,
          emailAddress,
          resumeAt: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when the form is invalid',
    [reviewId(), fc.supportedLocale(), fc.user(), acceptedInvitations()],
    ([reviewId, locale, user, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({
          body: UrlParams.fromInput({ useInvitedAddress: 'no', otherEmailAddress: 'not an email address' }),
          reviewId,
        })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.BadRequest,
          canonical: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: expect.anything(),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when the address has been verified in the meantime',
    [reviewId(), fc.supportedLocale(), fc.user(), acceptedInvitations(), fc.emailAddress()],
    ([reviewId, locale, user, invitations, emailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({
          body: UrlParams.fromInput({ useInvitedAddress: 'no', otherEmailAddress: emailAddress }),
          reviewId,
        })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => new ContactEmailAddressIsNotFound(),
            startVerificationOfContactEmailAddress: () => new ContactEmailAddressHasAlreadyBeenVerified(),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when the invited address can't be used",
    [
      reviewId(),
      fc.supportedLocale(),
      fc.user(),
      fc.uuid(),
      fc.emailAddress(),
      fc.constantFrom(new AcceptedInvitationIsNotFound(), new Commands.UnableToHandleCommand({})),
    ],
    ([reviewId, locale, user, invitationId, emailAddress, error]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({
          body: UrlParams.fromInput({ useInvitedAddress: invitationId }),
          reviewId,
        })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getAcceptedInvitations: () => Effect.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
          }),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => new ContactEmailAddressIsNotFound(),
            useAuthorInviteEmailAddress: () => error,
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when they haven't accepted an invitation",
    [reviewId(), fc.supportedLocale(), fc.user()],
    ([reviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.EnterEmailAddressSubmission({ body: UrlParams.empty, reviewId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => new InvitationNotFound() }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})
