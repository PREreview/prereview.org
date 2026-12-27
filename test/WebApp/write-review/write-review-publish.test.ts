import { Effect, Layer, Option } from 'effect'
import { format } from 'fp-ts-routing'
import { merge } from 'ts-deepmerge'
import { Locale } from '../../../src/Context.ts'
import { Clubs } from '../../../src/Domain/Clubs/index.ts'
import {
  ContactEmailAddresses,
  ContactEmailAddressIsNotFound,
} from '../../../src/Domain/ContactEmailAddresses/index.ts'
import {
  CompletedFormC,
  FormC,
  formKey,
  FormStore,
  PreprintReviews,
} from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import { UnableToHandleCommand } from '../../../src/EventSourcing/Commands.ts'
import * as Routes from '../../../src/routes.ts'
import { writeReviewEnterEmailAddressMatch, writeReviewMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { Uuid } from '../../../src/types/index.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { describe, expect, it, vi } from '../../vitest.ts'
import * as fc from './fc.ts'

describe('writeReviewPublish', () => {
  it.effect.prop(
    'when the user needs to say if the review is in their club',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.string(),
      fc.completedForm({ club: fc.constant(undefined) }),
      fc.user(),
      fc.supportedLocale(),
      fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
    ],
    ([preprintId, preprintTitle, method, newReview, user, locale, contactEmailAddress]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.ReviewAPreprintAddToAClub.href({ preprintId: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, { isPrereviewerAClubLead: () => Effect.succeed(true) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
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
      fc.string(),
      fc.completedForm(),
      fc.user(),
      fc.supportedLocale(),
      fc.unverifiedContactEmailAddress(),
      fc.clubName(),
    ],
    ([preprintId, preprintTitle, method, newReview, user, locale, contactEmailAddress, club]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewEnterEmailAddressMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(
            Clubs,
            newReview.club !== undefined
              ? { getClubName: () => Effect.succeed(club), isPrereviewerAClubLead: () => Effect.succeed(false) }
              : { isPrereviewerAClubLead: () => Effect.succeed(false) },
          ),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the user needs to enter an email address',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.string(),
      fc.completedForm(),
      fc.user(),
      fc.supportedLocale(),
      fc.clubName(),
    ],
    ([preprintId, preprintTitle, method, newReview, user, locale, club]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewEnterEmailAddressMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(
            Clubs,
            newReview.club !== undefined
              ? { getClubName: () => Effect.succeed(club), isPrereviewerAClubLead: () => Effect.succeed(false) }
              : { isPrereviewerAClubLead: () => Effect.succeed(false) },
          ),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the form is complete with a questions-based review',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.completedQuestionsForm(),
      fc.user(),
      fc.publicPersona(),
      fc.pseudonymPersona(),
      fc.supportedLocale(),
      fc.verifiedContactEmailAddress(),
      fc.uuid(),
      fc.clubName(),
    ],
    ([
      preprintId,
      preprintTitle,
      newReview,
      user,
      publicPersona,
      pseudonymPersona,
      locale,
      contactEmailAddress,
      preprintReviewId,
      club,
    ]) => {
      const importUnpublishedPreprintReview = vi.fn<typeof PreprintReviews.Service.importUnpublishedPreprintReview>(
        () => Effect.void,
      )
      const requestPublicationOfPreprintReview = vi.fn<
        typeof PreprintReviews.Service.requestPublicationOfPreprintReview
      >(() => Effect.void)

      return Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            runtime,
          })(),
        )

        expect(importUnpublishedPreprintReview).toHaveBeenCalledWith(
          expect.objectContaining({ preprintReviewId, authorId: user.orcid, preprintId: preprintTitle.id }),
        )
        expect(requestPublicationOfPreprintReview).toHaveBeenCalledWith(expect.objectContaining({ preprintReviewId }))
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId }),
        })
        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toBeUndefined()
      }).pipe(
        Effect.provide([
          Layer.mock(
            Clubs,
            newReview.club !== undefined
              ? { getClubName: () => Effect.succeed(club), isPrereviewerAClubLead: () => Effect.succeed(false) }
              : { isPrereviewerAClubLead: () => Effect.succeed(false) },
          ),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {
            importUnpublishedPreprintReview,
            addInvitationToAppearOnAPreprintReview: () => Effect.void,
            requestPublicationOfPreprintReview,
          }),
          Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(preprintReviewId) }),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      )
    },
  )

  it.effect.prop(
    'when the form is complete with a freeform review',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.completedFreeformForm(),
      fc.user(),
      fc.publicPersona(),
      fc.pseudonymPersona(),
      fc.supportedLocale(),
      fc.verifiedContactEmailAddress(),
      fc.uuid(),
      fc.clubName(),
    ],
    ([
      preprintId,
      preprintTitle,
      newReview,
      user,
      publicPersona,
      pseudonymPersona,
      locale,
      contactEmailAddress,
      preprintReviewId,
      club,
    ]) => {
      const importUnpublishedPreprintReview = vi.fn<typeof PreprintReviews.Service.importUnpublishedPreprintReview>(
        () => Effect.void,
      )
      const requestPublicationOfPreprintReview = vi.fn<
        typeof PreprintReviews.Service.requestPublicationOfPreprintReview
      >(() => Effect.void)

      return Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            runtime,
          })(),
        )

        expect(importUnpublishedPreprintReview).toHaveBeenCalledWith(
          expect.objectContaining({ preprintReviewId, authorId: user.orcid, preprintId: preprintTitle.id }),
        )
        expect(requestPublicationOfPreprintReview).toHaveBeenCalledWith(expect.objectContaining({ preprintReviewId }))
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId }),
        })
        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toBeUndefined()
      }).pipe(
        Effect.provide([
          Layer.mock(
            Clubs,
            newReview.club !== undefined
              ? { getClubName: () => Effect.succeed(club), isPrereviewerAClubLead: () => Effect.succeed(false) }
              : { isPrereviewerAClubLead: () => Effect.succeed(false) },
          ),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {
            importUnpublishedPreprintReview,
            addInvitationToAppearOnAPreprintReview: () => Effect.void,
            requestPublicationOfPreprintReview,
          }),
          Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(preprintReviewId) }),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      )
    },
  )

  it.effect.prop(
    'when the form is incomplete',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc.string(),
      fc.incompleteForm(),
      fc.user(),
      fc.supportedLocale(),
      fc.either(fc.constant(new ContactEmailAddressIsNotFound()), fc.contactEmailAddress()),
    ],
    ([preprintId, preprintTitle, method, newPrereview, user, locale, contactEmailAddress]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newPrereview))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: expect.stringContaining(`${format(writeReviewMatch.formatter, { id: preprintTitle.id })}/`),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, { isPrereviewerAClubLead: () => Effect.succeed(false) }),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when there is no form',
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, preprintTitle, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be loaded',
    [fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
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
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsUnavailable({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint has been withdrawn',
    [fc.withdrawnPreprintTitle(), fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([withdrawnPreprint, preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: withdrawnPreprint.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(withdrawnPreprint) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the preprint cannot be found',
    [fc.indeterminatePreprintId(), fc.string(), fc.user(), fc.supportedLocale()],
    ([preprintId, method, user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            runtime,
          })(),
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
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsNotFound({}) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    "when there isn't a session",
    [fc.indeterminatePreprintId(), fc.preprintTitle(), fc.string(), fc.supportedLocale()],
    ([preprintId, preprintTitle, method, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user: undefined })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewMatch.formatter, { id: preprintTitle.id }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(Uuid.GenerateUuid, {}),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )

  it.effect.prop(
    'when the PREreview cannot be published',
    [
      fc.indeterminatePreprintId(),
      fc.preprintTitle(),
      fc
        .tuple(fc.incompleteForm(), fc.completedForm().map(CompletedFormC.encode))
        .map(parts => merge.withOptions({ mergeArrays: false }, ...parts)),
      fc.user(),
      fc.publicPersona(),
      fc.pseudonymPersona(),
      fc.supportedLocale(),
      fc.verifiedContactEmailAddress(),
      fc.clubName(),
      fc.uuid(),
    ],
    ([
      preprintId,
      preprintTitle,
      newReview,
      user,
      publicPersona,
      pseudonymPersona,
      locale,
      contactEmailAddress,
      club,
      preprintReviewId,
    ]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | PreprintReviews
          | Uuid.GenerateUuid
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            runtime,
          })(),
        )

        expect(actual).toStrictEqual({
          _tag: 'StreamlinePageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toStrictEqual(FormC.encode(newReview))
      }).pipe(
        Effect.provide([
          Layer.mock(
            Clubs,
            newReview.club !== undefined
              ? { getClubName: () => Effect.succeed(club), isPrereviewerAClubLead: () => Effect.succeed(false) }
              : { isPrereviewerAClubLead: () => Effect.succeed(false) },
          ),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          Layer.mock(PreprintReviews, {
            importUnpublishedPreprintReview: () => Effect.void,
            addInvitationToAppearOnAPreprintReview: () => Effect.void,
            requestPublicationOfPreprintReview: () => new UnableToHandleCommand({}),
          }),
          Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(preprintReviewId) }),
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          FormStore.layerInMemory,
        ]),
      ),
  )
})
