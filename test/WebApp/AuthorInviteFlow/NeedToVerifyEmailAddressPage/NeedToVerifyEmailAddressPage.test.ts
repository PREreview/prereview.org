import { Effect, Layer, Option } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { InvitationNotFound } from '../../../../src/Domain/AuthorInvites/GetAcceptedInvitations/Query.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import {
  ContactEmailAddresses,
  ContactEmailAddressIsNotFound,
} from '../../../../src/Domain/ContactEmailAddresses/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/NeedToVerifyEmailAddressPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const reviewId = () => fc.oneof(fc.uuid(), fc.integer({ min: 1 }))

const acceptedInvitations = () =>
  fc.nonEmptyArray(
    fc.record({
      invitationId: fc.uuid(),
      emailAddress: fc.oneof(fc.emailAddress().map(Option.some), fc.constant(Option.none())),
    }),
  )

describe('NeedToVerifyEmailAddressPage', () => {
  it.effect.prop(
    'when the contact address is unverified',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.unverifiedContactEmailAddress(), acceptedInvitations()],
    ([reviewId, locale, user, contactEmailAddress, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.OK,
          canonical: Routes.AuthorInviteNeedToVerifyEmailAddress.href({ reviewId }),
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when the contact address is verified',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.verifiedContactEmailAddress(), acceptedInvitations()],
    ([reviewId, locale, user, contactEmailAddress, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteConfirmAuthorChoices.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when there is no contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), acceptedInvitations()],
    ([reviewId, locale, user, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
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
    "when they haven't accepted an invitation",
    [reviewId(), fc.supportedLocale(), fc.user(), fc.unverifiedContactEmailAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewId })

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
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when the details can't be loaded",
    [reviewId(), fc.supportedLocale(), fc.user(), acceptedInvitations()],
    ([reviewId, locale, user, invitations]) =>
      Effect.gen(function* () {
        const actual = yield* _.NeedToVerifyEmailAddressPage({ reviewId })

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
          Layer.mock(AuthorInvites.AuthorInvites, { getAcceptedInvitations: () => Effect.succeed(invitations) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new Queries.UnableToQuery({}) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})
