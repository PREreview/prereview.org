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
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/EnterEmailAddressPage/index.ts'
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
