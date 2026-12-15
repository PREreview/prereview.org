import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import {
  ContactEmailAddresses,
  ContactEmailAddressIsNotFound,
} from '../../../../src/Domain/ContactEmailAddresses/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/ConfirmAuthorChoicesPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const reviewId = () => fc.oneof(fc.uuid(), fc.integer({ min: 1 }))

const withoutAVerifiedContactAddress = () =>
  fc.oneof(fc.unverifiedContactEmailAddress().map(Effect.succeed), fc.constant(new ContactEmailAddressIsNotFound()))

describe('ConfirmAuthorChoicesPage', () => {
  it.effect.prop(
    'when there is a verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.verifiedContactEmailAddress(), fc.publicPersona()],
    ([reviewId, locale, user, contactEmailAddress, persona]) =>
      Effect.gen(function* () {
        const actual = yield* _.ConfirmAuthorChoicesPage({ reviewId })

        expect(actual).toMatchObject({ _tag: 'StreamlinePageResponse', status: StatusCodes.OK })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getAuthorChoicesToConfirm: () => Effect.succeed({ persona: 'public' }),
          }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.mock(Prereviewers.Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when there is no verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), withoutAVerifiedContactAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.ConfirmAuthorChoicesPage({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getAuthorChoicesToConfirm: () => Effect.succeed({ persona: 'public' }),
          }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => contactEmailAddress }),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    "when the contact address can't be loaded",
    [reviewId(), fc.supportedLocale(), fc.user()],
    ([reviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.ConfirmAuthorChoicesPage({ reviewId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.ServiceUnavailable })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            getAuthorChoicesToConfirm: () => Effect.succeed({ persona: 'public' }),
          }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new Queries.UnableToQuery({}) }),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})

describe('ConfirmAuthorChoicesSubmission', () => {
  it.effect.prop(
    'when there is a verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), fc.verifiedContactEmailAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const confirmAuthorChoices = vi.fn<(typeof AuthorInvites.AuthorInvites.Service)['confirmAuthorChoices']>(
          () => Effect.void,
        )

        const actual = yield* Effect.provide(
          _.ConfirmAuthorChoicesSubmission({ reviewId }),
          Layer.mock(AuthorInvites.AuthorInvites, { confirmAuthorChoices }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInvitePublished.href({ reviewId }),
        })
        expect(confirmAuthorChoices).toHaveBeenCalled()
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when there is no verified contact address',
    [reviewId(), fc.supportedLocale(), fc.user(), withoutAVerifiedContactAddress()],
    ([reviewId, locale, user, contactEmailAddress]) =>
      Effect.gen(function* () {
        const actual = yield* _.ConfirmAuthorChoicesSubmission({ reviewId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => contactEmailAddress }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})
