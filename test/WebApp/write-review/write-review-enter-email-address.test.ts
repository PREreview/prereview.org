import { Effect, Layer, Tuple } from 'effect'
import { format } from 'fp-ts-routing'
import { Locale } from '../../../src/Context.ts'
import {
  ContactEmailAddresses,
  ContactEmailAddressIsNotFound,
} from '../../../src/Domain/ContactEmailAddresses/index.ts'
import { FormC, formKey, FormStore } from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import {
  writeReviewMatch,
  writeReviewNeedToVerifyEmailAddressMatch,
  writeReviewPublishMatch,
} from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it, vi } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewEnterEmailAddress', () => {
  it.effect.prop(
    'when the user has a verified email address',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.string(),
      fc.form(),
      fc.user(),
      fc.supportedLocale(),
      fc.verifiedContactEmailAddress(),
    ],
    ([preprintId, preprintTitle, body, method, newReview, user, locale, contactEmailAddress]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store

        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprintTitle.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the user needs to verify their email address',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.anything(),
      fc.requestMethod().filter(method => method !== 'POST'),
      fc.form(),
      fc.user(),
      fc.supportedLocale(),
      fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.unverifiedContactEmailAddress()),
    ],
    ([preprintId, preprintTitle, body, method, newReview, user, locale, contactEmailAddress]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({ runtime }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when an email address is given',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.emailAddress().map(emailAddress => Tuple.make({ emailAddress }, emailAddress)),
      fc.user(),
      fc.supportedLocale(),
      fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.unverifiedContactEmailAddress()),
      fc.form(),
    ],
    ([preprintId, preprintTitle, [body, emailAddress], user, locale, contactEmailAddress, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))
        const startVerificationOfContactEmailAddress = vi.fn<
          (typeof ContactEmailAddresses.Service)['startVerificationOfContactEmailAddress']
        >(() => Effect.void)

        const runtime = yield* Effect.provide(
          Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>(),
          Layer.mock(ContactEmailAddresses, {
            getContactEmailAddress: () => Effect.fromResult(contactEmailAddress),
            startVerificationOfContactEmailAddress,
          }),
        )

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method: 'POST', locale, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewNeedToVerifyEmailAddressMatch.formatter, { id: preprintTitle.id }),
        })
        expect(startVerificationOfContactEmailAddress).toHaveBeenCalledWith({
          orcidId: user.orcid,
          emailAddress,
          resumeAt: format(writeReviewPublishMatch.formatter, { id: preprintTitle.id }) as `/${string}`,
        })
      }).pipe(
        Effect.provide([
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when an email address isn't given",
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.record({
        emailAddress: fc
          .string()
          .filter(string => !string.includes('.') || !string.includes('@') || string === '' || /\s/g.test(string)),
      }),
      fc.user(),
      fc.supportedLocale(),
      fc.form(),
    ],
    ([preprintId, preprintTitle, body, user, locale, newReview]) =>
      Effect.gen(function* () {
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method: 'POST', locale, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.BadRequest,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'form',
          js: ['error-summary.js'],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() }),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when there is no form',
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, preprintTitle, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({
            runtime,
          }),
        )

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
          Layer.mock(ContactEmailAddresses, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsUnavailable({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [
      fc.withdrawnPreprintTitle(),
      fc.indeterminatePreprintId(),
      fc.anything(),
      fc.string(),
      fc.user(),
      fc.supportedLocale(),
    ],
    ([withdrawnPreprint, preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(withdrawnPreprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.anything(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, body, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user })({
            runtime,
          }),
        )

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
          Layer.mock(ContactEmailAddresses, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsNotFound({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.anything(), fc.string(), fc.supportedLocale()],
    ([preprintId, preprintTitle, body, method, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<FormStore.Store | ContactEmailAddresses | Locale | Preprints>()

        const actual = yield* Effect.promise(
          _.writeReviewEnterEmailAddress({ body, id: preprintId, method, locale, user: undefined })({
            runtime,
          }),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(ContactEmailAddresses, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )
})
