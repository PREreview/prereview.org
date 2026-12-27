import { Effect, Option, pipe } from 'effect'
import * as C from 'io-ts/lib/Codec.js'
import * as E from 'io-ts/lib/Encoder.js'
import type { LanguageCode } from 'iso-639-1'
import { match, P } from 'ts-pattern'
import { Locale } from '../../Context.ts'
import { LanguageDetection } from '../../ExternalInteractions/index.ts'
import { fixHeadingLevels, RawHtmlC } from '../../html.ts'
import { type SupportedLocale, translate } from '../../locales/index.ts'
import { EmailAddressC } from '../../types/EmailAddress.ts'
import { localeToIso6391 } from '../../types/iso639.ts'
import { NameC } from '../../types/Name.ts'
import { NonEmptyStringC } from '../../types/NonEmptyString.ts'
import { type Uuid, UuidC } from '../../types/Uuid.ts'
import type { Form } from './legacy-form.ts'

export type CompletedForm = C.TypeOf<typeof CompletedFormC>

export const CompletedFormC = pipe(
  C.struct({
    conduct: C.literal('yes'),
    moreAuthors: C.literal('yes', 'yes-private', 'no'),
    persona: C.literal('public', 'pseudonym'),
  }),
  C.intersect(
    C.partial({
      club: C.nullable(UuidC as C.Codec<unknown, Uuid, Uuid>),
    }),
  ),
  C.intersect(
    C.sum('generativeAiIdeas')({
      yes: pipe(
        C.struct({
          generativeAiIdeas: C.literal('yes'),
        }),
        C.intersect(
          C.partial({
            generativeAiIdeasDetails: NonEmptyStringC,
          }),
        ),
      ),
      no: C.struct({
        generativeAiIdeas: C.literal('no'),
      }),
    }),
  ),
  C.intersect(
    C.sum('competingInterests')({
      yes: C.struct({
        competingInterests: C.literal('yes'),
        competingInterestsDetails: NonEmptyStringC,
      }),
      no: C.struct({
        competingInterests: C.literal('no'),
      }),
    }),
  ),
  C.intersect(
    C.sum('moreAuthors')({
      yes: C.struct({
        moreAuthors: C.literal('yes'),
        otherAuthors: pipe(C.array(C.struct({ name: NameC, emailAddress: EmailAddressC })), C.readonly),
      }),
      'yes-private': C.struct({
        moreAuthors: C.literal('yes-private'),
      }),
      no: C.struct({
        moreAuthors: C.literal('no'),
      }),
    }),
  ),
  C.intersect(
    C.sum('reviewType')({
      questions: pipe(
        C.struct({
          reviewType: C.literal('questions'),
          alreadyWritten: C.literal('no'),
          introductionMatches: C.literal('yes', 'partly', 'no', 'skip'),
          methodsAppropriate: C.literal(
            'inappropriate',
            'somewhat-inappropriate',
            'adequate',
            'mostly-appropriate',
            'highly-appropriate',
            'skip',
          ),
          resultsSupported: C.literal(
            'not-supported',
            'partially-supported',
            'neutral',
            'well-supported',
            'strongly-supported',
            'skip',
          ),
          dataPresentation: C.literal(
            'inappropriate-unclear',
            'somewhat-inappropriate-unclear',
            'neutral',
            'mostly-appropriate-clear',
            'highly-appropriate-clear',
            'skip',
          ),
          findingsNextSteps: C.literal(
            'inadequately',
            'insufficiently',
            'adequately',
            'clearly-insightfully',
            'exceptionally',
            'skip',
          ),
          novel: C.literal('no', 'limited', 'some', 'substantial', 'highly', 'skip'),
          languageEditing: C.literal('yes', 'no'),
          shouldRead: C.literal('no', 'yes-but', 'yes'),
          readyFullReview: C.literal('no', 'yes-changes', 'yes'),
        }),
        C.intersect(
          C.partial({
            introductionMatchesDetails: C.partial({
              yes: NonEmptyStringC,
              partly: NonEmptyStringC,
              no: NonEmptyStringC,
            }),
            methodsAppropriateDetails: C.partial({
              inappropriate: NonEmptyStringC,
              'somewhat-inappropriate': NonEmptyStringC,
              adequate: NonEmptyStringC,
              'mostly-appropriate': NonEmptyStringC,
              'highly-appropriate': NonEmptyStringC,
            }),
            resultsSupportedDetails: C.partial({
              'not-supported': NonEmptyStringC,
              'partially-supported': NonEmptyStringC,
              neutral: NonEmptyStringC,
              'well-supported': NonEmptyStringC,
              'strongly-supported': NonEmptyStringC,
            }),
            dataPresentationDetails: C.partial({
              'inappropriate-unclear': NonEmptyStringC,
              'somewhat-inappropriate-unclear': NonEmptyStringC,
              neutral: NonEmptyStringC,
              'mostly-appropriate-clear': NonEmptyStringC,
              'highly-appropriate-clear': NonEmptyStringC,
            }),
            findingsNextStepsDetails: C.partial({
              inadequately: NonEmptyStringC,
              insufficiently: NonEmptyStringC,
              adequately: NonEmptyStringC,
              'clearly-insightfully': NonEmptyStringC,
              exceptionally: NonEmptyStringC,
              skip: NonEmptyStringC,
            }),
            novelDetails: C.partial({
              no: NonEmptyStringC,
              limited: NonEmptyStringC,
              some: NonEmptyStringC,
              substantial: NonEmptyStringC,
              highly: NonEmptyStringC,
            }),
            languageEditingDetails: C.partial({
              yes: NonEmptyStringC,
              no: NonEmptyStringC,
            }),
            shouldReadDetails: C.partial({
              no: NonEmptyStringC,
              'yes-but': NonEmptyStringC,
              yes: NonEmptyStringC,
            }),
            readyFullReviewDetails: C.partial({
              no: NonEmptyStringC,
              'yes-changes': NonEmptyStringC,
              yes: NonEmptyStringC,
            }),
          }),
        ),
        C.imap(
          values => ({
            ...values,
            introductionMatchesDetails:
              values.introductionMatches !== 'skip' &&
              values.introductionMatchesDetails?.[values.introductionMatches] !== undefined
                ? values.introductionMatchesDetails[values.introductionMatches]
                : undefined,
            methodsAppropriateDetails:
              values.methodsAppropriate !== 'skip' &&
              values.methodsAppropriateDetails?.[values.methodsAppropriate] !== undefined
                ? values.methodsAppropriateDetails[values.methodsAppropriate]
                : undefined,
            resultsSupportedDetails:
              values.resultsSupported !== 'skip' &&
              values.resultsSupportedDetails?.[values.resultsSupported] !== undefined
                ? values.resultsSupportedDetails[values.resultsSupported]
                : undefined,
            dataPresentationDetails:
              values.dataPresentation !== 'skip' &&
              values.dataPresentationDetails?.[values.dataPresentation] !== undefined
                ? values.dataPresentationDetails[values.dataPresentation]
                : undefined,
            findingsNextStepsDetails:
              values.findingsNextSteps !== 'skip' &&
              values.findingsNextStepsDetails?.[values.findingsNextSteps] !== undefined
                ? values.findingsNextStepsDetails[values.findingsNextSteps]
                : undefined,
            novelDetails:
              values.novel !== 'skip' && values.novelDetails?.[values.novel] !== undefined
                ? values.novelDetails[values.novel]
                : undefined,
            languageEditingDetails: values.languageEditingDetails?.[values.languageEditing],
            shouldReadDetails: values.shouldReadDetails?.[values.shouldRead],
            readyFullReviewDetails: values.readyFullReviewDetails?.[values.readyFullReview],
          }),
          values => ({
            ...values,
            introductionMatchesDetails:
              values.introductionMatches !== 'skip' && values.introductionMatchesDetails !== undefined
                ? { [values.introductionMatches]: values.introductionMatchesDetails }
                : {},
            methodsAppropriateDetails:
              values.methodsAppropriate !== 'skip' && values.methodsAppropriateDetails !== undefined
                ? { [values.methodsAppropriate]: values.methodsAppropriateDetails }
                : {},
            resultsSupportedDetails:
              values.resultsSupported !== 'skip' && values.resultsSupportedDetails !== undefined
                ? { [values.resultsSupported]: values.resultsSupportedDetails }
                : {},
            dataPresentationDetails:
              values.dataPresentation !== 'skip' && values.dataPresentationDetails !== undefined
                ? { [values.dataPresentation]: values.dataPresentationDetails }
                : {},
            findingsNextStepsDetails:
              values.findingsNextSteps !== 'skip' && values.findingsNextStepsDetails !== undefined
                ? { [values.findingsNextSteps]: values.findingsNextStepsDetails }
                : {},
            novelDetails:
              values.novel !== 'skip' && values.novelDetails !== undefined
                ? { [values.novel]: values.novelDetails }
                : {},
            languageEditingDetails:
              values.languageEditingDetails !== undefined
                ? { [values.languageEditing]: values.languageEditingDetails }
                : {},
            shouldReadDetails:
              values.shouldReadDetails !== undefined ? { [values.shouldRead]: values.shouldReadDetails } : {},
            readyFullReviewDetails:
              values.readyFullReviewDetails !== undefined
                ? { [values.readyFullReview]: values.readyFullReviewDetails }
                : {},
          }),
        ),
      ),
      freeform: C.struct({
        reviewType: C.literal('freeform'),
        alreadyWritten: C.literal('no', 'yes'),
        review: C.make(RawHtmlC, E.id()),
      }),
    }),
  ),
) satisfies C.Codec<Form, Form, any> // oxlint-disable-line typescript/no-explicit-any

export const guessLanguage = (form: CompletedForm) =>
  match(form)
    .returnType<Effect.Effect<Option.Option<LanguageCode>, never, Locale | LanguageDetection.LanguageDetection>>()
    .with({ reviewType: 'questions' }, () => Locale.useSync(localeToIso6391))
    .with({ reviewType: 'freeform' }, form => Effect.option(LanguageDetection.detectLanguage(form.review)))
    .exhaustive()

export const getCompetingInterests = (form: CompletedForm, locale: SupportedLocale) =>
  match(form)
    .with({ competingInterests: 'yes' }, form => form.competingInterestsDetails)
    .with({ competingInterests: 'no', moreAuthors: P.union('yes', 'yes-private') }, () =>
      translate(locale, 'write-review', 'competingInterestsAuthorsNo')(),
    )
    .with({ competingInterests: 'no', moreAuthors: 'no' }, () =>
      translate(locale, 'write-review', 'competingInterestsNo')(),
    )
    .exhaustive()

export const getUseOfAi = (form: CompletedForm, locale: SupportedLocale) =>
  match([form.generativeAiIdeas, form.moreAuthors])
    .with(['yes', P.union('yes', 'yes-private')], () => translate(locale, 'write-review', 'aiIdeasAuthorsStatement')())
    .with(['yes', 'no'], () => translate(locale, 'write-review', 'aiIdeasStatement')())
    .with(['no', P.union('yes', 'yes-private')], () => translate(locale, 'write-review', 'noAiIdeasAuthorsStatement')())
    .with(['no', 'no'], () => translate(locale, 'write-review', 'noAiIdeasStatement')())
    .exhaustive()

export const getLicense = (form: CompletedForm) =>
  match(form.generativeAiIdeas)
    .with('yes', () => 'CC0-1.0' as const)
    .with('no', () => 'CC-BY-4.0' as const)
    .exhaustive()

export const formToUseOfAi = (form: CompletedForm) =>
  form.generativeAiIdeas === 'yes'
    ? { _tag: 'Yes' as const, comment: Option.fromNullishOr(form.generativeAiIdeasDetails) }
    : { _tag: 'No' as const }

export const formToCompetingInterests = (form: CompletedForm) =>
  form.competingInterests === 'yes'
    ? { _tag: 'Yes' as const, comment: form.competingInterestsDetails }
    : { _tag: 'No' as const }

export const formToContent = (form: CompletedForm) =>
  match(form)
    .with({ reviewType: 'freeform' }, form => ({ _tag: 'Full' as const, text: fixHeadingLevels(1, form.review) }))
    .with({ reviewType: 'questions' }, form => ({
      _tag: 'Structured' as const,
      introductionMatches: {
        answer: form.introductionMatches,
        comment: Option.fromNullishOr(form.introductionMatchesDetails),
      },
      methodsAppropriate: {
        answer: (
          {
            inappropriate: 'highly-inappropriate',
            'somewhat-inappropriate': 'somewhat-inappropriate',
            adequate: 'neither',
            'mostly-appropriate': 'somewhat-appropriate',
            'highly-appropriate': 'highly-appropriate',
            skip: 'skip',
          } as const
        )[form.methodsAppropriate],
        comment: Option.fromNullishOr(form.methodsAppropriateDetails),
      },
      conclusionsSupported: {
        answer: (
          {
            'not-supported': 'highly-unsupported',
            'partially-supported': 'somewhat-unsupported',
            neutral: 'neither',
            'well-supported': 'somewhat-supported',
            'strongly-supported': 'highly-supported',
            skip: 'skip',
          } as const
        )[form.resultsSupported],
        comment: Option.fromNullishOr(form.resultsSupportedDetails),
      },
      dataPresentation: {
        answer: (
          {
            'inappropriate-unclear': 'highly-inappropriate-or-unclear',
            'somewhat-inappropriate-unclear': 'somewhat-inappropriate-or-unclear',
            neutral: 'neither',
            'mostly-appropriate-clear': 'somewhat-appropriate-and-clear',
            'highly-appropriate-clear': 'highly-appropriate-and-clear',
            skip: 'skip',
          } as const
        )[form.dataPresentation],
        comment: Option.fromNullishOr(form.dataPresentationDetails),
      },
      findingsNextSteps: {
        answer: (
          {
            inadequately: 'very-unclearly',
            insufficiently: 'somewhat-unclearly',
            adequately: 'neither',
            'clearly-insightfully': 'somewhat-clearly',
            exceptionally: 'very-clearly',
            skip: 'skip',
          } as const
        )[form.findingsNextSteps],
        comment: Option.fromNullishOr(form.findingsNextStepsDetails),
      },
      advancingKnowledge: {
        answer: (
          {
            no: 'not-at-all',
            limited: 'not',
            some: 'moderately',
            substantial: 'somewhat',
            highly: 'highly',
            skip: 'skip',
          } as const
        )[form.novel],
        comment: Option.fromNullishOr(form.novelDetails),
      },
      languageEditing: {
        answer: form.languageEditing,
        comment: Option.fromNullishOr(form.languageEditingDetails),
      },
      wouldRecommend: {
        answer: form.shouldRead,
        comment: Option.fromNullishOr(form.shouldReadDetails),
      },
      readyForAttention: {
        answer: (
          {
            no: 'no-need-major-revision',
            'yes-changes': 'yes-needs-minor-changes',
            yes: 'yes-as-is',
          } as const
        )[form.readyFullReview],
        comment: Option.fromNullishOr(form.readyFullReviewDetails),
      },
    }))
    .exhaustive()
