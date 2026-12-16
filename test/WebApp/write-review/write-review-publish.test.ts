import { Effect, Layer, Option } from 'effect'
import { format } from 'fp-ts-routing'
import * as TE from 'fp-ts/lib/TaskEither.js'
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
  type PublishPrereviewEnv,
} from '../../../src/Domain/PreprintReviews/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../src/Domain/Prereviewers/index.ts'
import { LanguageDetection, OpenAlexWorks } from '../../../src/ExternalInteractions/index.ts'
import * as FeatureFlags from '../../../src/FeatureFlags.ts'
import * as Routes from '../../../src/routes.ts'
import { writeReviewEnterEmailAddressMatch, writeReviewMatch, writeReviewPublishedMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import { localeToIso6391 } from '../../../src/types/iso639.ts'
import type { AddToSessionEnv } from '../../../src/WebApp/session.ts'
import * as _ from '../../../src/WebApp/write-review/index.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({ canClubLeadsAddReviewsToClubs: true }),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          Layer.mock(Clubs, newReview.club ? { getClubName: () => Effect.succeed(club) } : {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          Layer.mock(Clubs, newReview.club ? { getClubName: () => Effect.succeed(club) } : {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => new ContactEmailAddressIsNotFound() }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
      fc.doi(),
      fc.integer(),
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
      reviewDoi,
      reviewId,
      club,
    ]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(CompletedFormC.encode(newReview)))
        const publishPrereview = vi.fn<PublishPrereviewEnv['publishPrereview']>(() => TE.right([reviewDoi, reviewId]))
        const addToSession = vi.fn<AddToSessionEnv['addToSession']>(() => TE.of(undefined))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            addToSession,
            publishPrereview,
            runtime,
          })(),
        )

        expect(publishPrereview).toHaveBeenCalledWith({
          conduct: 'yes',
          otherAuthors: newReview.moreAuthors === 'yes' ? newReview.otherAuthors : [],
          persona: newReview.persona === 'public' ? publicPersona : pseudonymPersona,
          club: Option.fromNullishOr(newReview.club),
          preprint: preprintTitle,
          content: expect.objectContaining({ _tag: 'Structured' }),
          competingInterests: expect.objectContaining({ _tag: newReview.competingInterests === 'yes' ? 'Yes' : 'No' }),
          useOfAi: expect.objectContaining({ _tag: newReview.generativeAiIdeas === 'yes' ? 'Yes' : 'No' }),
          language: localeToIso6391(locale),
          license: newReview.generativeAiIdeas === 'yes' ? 'CC0-1.0' : 'CC-BY-4.0',
          locale,
          user: { orcidId: user.orcid, pseudonym: pseudonymPersona.pseudonym },
        })
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewPublishedMatch.formatter, { id: preprintTitle.id }),
        })
        expect(addToSession).toHaveBeenCalledWith('published-review', {
          doi: reviewDoi,
          moreAuthors: newReview.moreAuthors,
          otherAuthors: newReview.moreAuthors === 'yes' ? newReview.otherAuthors.length : 0,
          persona: newReview.persona,
          id: reviewId,
        })
        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toBeUndefined()
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, newReview.club ? { getClubName: () => Effect.succeed(club) } : {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, { importPreprintReview: () => Effect.void }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
          FormStore.layerInMemory,
        ]),
      ),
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
      fc.doi(),
      fc.integer(),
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
      reviewDoi,
      reviewId,
      club,
    ]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))
        const publishPrereview = vi.fn<PublishPrereviewEnv['publishPrereview']>(() => TE.right([reviewDoi, reviewId]))
        const addToSession = vi.fn<AddToSessionEnv['addToSession']>(() => TE.of(undefined))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            addToSession,
            publishPrereview,
            runtime,
          })(),
        )

        expect(publishPrereview).toHaveBeenCalledWith({
          conduct: 'yes',
          otherAuthors: newReview.moreAuthors === 'yes' ? newReview.otherAuthors : [],
          persona: newReview.persona === 'public' ? publicPersona : pseudonymPersona,
          club: Option.fromNullishOr(newReview.club),
          preprint: preprintTitle,
          content: { _tag: 'Full', text: expect.htmlContaining(newReview.review) as never },
          competingInterests: expect.objectContaining({ _tag: newReview.competingInterests === 'yes' ? 'Yes' : 'No' }),
          useOfAi: expect.objectContaining({ _tag: newReview.generativeAiIdeas === 'yes' ? 'Yes' : 'No' }),
          language: expect.anything(),
          license: newReview.generativeAiIdeas === 'yes' ? 'CC0-1.0' : 'CC-BY-4.0',
          locale,
          user: { orcidId: user.orcid, pseudonym: pseudonymPersona.pseudonym },
        })
        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: format(writeReviewPublishedMatch.formatter, { id: preprintTitle.id }),
        })
        expect(addToSession).toHaveBeenCalledWith('published-review', {
          doi: reviewDoi,
          moreAuthors: newReview.moreAuthors,
          otherAuthors: newReview.moreAuthors === 'yes' ? newReview.otherAuthors.length : 0,
          persona: newReview.persona,
          id: reviewId,
        })
        expect(
          yield* Effect.map(formStore.get(formKey(user.orcid, preprintTitle.id)), Option.getOrUndefined),
        ).toBeUndefined()
      }).pipe(
        Effect.provide([
          Layer.mock(Clubs, newReview.club ? { getClubName: () => Effect.succeed(club) } : {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, { importPreprintReview: () => Effect.void }),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getTopics: () => Effect.succeed([]) }),
          FormStore.layerInMemory,
        ]),
      ),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newPrereview))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          Layer.mock(Clubs, {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.fromResult(contactEmailAddress) }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsUnavailable({}) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(withdrawnPreprint) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => new PreprintIsNotFound({}) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method, user: undefined })({
            addToSession: shouldNotBeCalled,
            publishPrereview: shouldNotBeCalled,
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
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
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
    ]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<
          | FormStore.Store
          | Clubs
          | ContactEmailAddresses
          | FeatureFlags.FeatureFlags
          | LanguageDetection.LanguageDetection
          | Locale
          | Prereviewers.Prereviewers
          | Preprints
          | PreprintReviews
          | OpenAlexWorks.OpenAlexWorks
        >()
        const formStore = yield* FormStore.Store
        yield* formStore.set(formKey(user.orcid, preprintTitle.id), FormC.encode(newReview))

        const actual = yield* Effect.promise(() =>
          _.writeReviewPublish({ id: preprintId, locale, method: 'POST', user })({
            addToSession: shouldNotBeCalled,
            publishPrereview: () => TE.left('unavailable'),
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
          Layer.mock(Clubs, newReview.club ? { getClubName: () => Effect.succeed(club) } : {}),
          Layer.mock(ContactEmailAddresses, { getContactEmailAddress: () => Effect.succeed(contactEmailAddress) }),
          FeatureFlags.layer({}),
          LanguageDetection.layerCld,
          Layer.succeed(Locale, locale),
          Layer.mock(Prereviewers.Prereviewers, {
            getPublicPersona: () => Effect.succeed(publicPersona),
            getPseudonymPersona: () => Effect.succeed(pseudonymPersona),
          }),
          Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprintTitle) }),
          Layer.mock(PreprintReviews, {}),
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
          FormStore.layerInMemory,
        ]),
      ),
  )
})
