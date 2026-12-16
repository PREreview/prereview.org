import { Array, Match, Option, pipe } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { ClubName } from '../../../Domain/Clubs/index.ts'
import type * as PreprintReviews from '../../../Domain/PreprintReviews/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import type { Zenodo } from '../../../ExternalApis/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import {
  DefaultLocale,
  getLocaleForLanguage,
  isUserSelectableLanguage,
  translate,
  type SupportedLocale,
} from '../../../locales/index.ts'
import type { Name } from '../../../types/index.ts'
import { iso6391To3 } from '../../../types/iso639.ts'
import type { NonEmptyString } from '../../../types/NonEmptyString.ts'

type Creator = NonNullable<Zenodo.Draft['metadata']['creators']>[number]

export interface PreprintReview {
  readonly persona: Prereviewers.Persona
  readonly anonymousAuthors: number
  readonly club: Option.Option<ClubName>
  readonly language: Option.Option<LanguageCode>
  readonly content: PreprintReviews.PublishedPreprintReview['content']
  readonly competingInterests: PreprintReviews.PublishedPreprintReview['competingInterests']
  readonly useOfAi: PreprintReviews.PublishedPreprintReview['useOfAi']
  readonly license: 'CC0-1.0' | 'CC-BY-4.0'
  readonly requested: boolean
  readonly preprint: {
    readonly id: Preprints.IndeterminatePreprintId
    readonly title: Html
  }
  readonly subjects: ReadonlyArray<{ readonly id: URL; readonly name: Name.Name }>
  readonly publicationDate: Temporal.PlainDate
}

export const PreprintReviewToZenodoRecord = (review: PreprintReview, url: URL) => {
  const reviewHtml = PreprintReviewToHtml(review)

  return {
    metadata: PreprintReviewToMetadata(review, reviewHtml, url),
    customFields: PreprintReviewToCustomFields(review),
    file: { name: 'review.html', content: reviewHtml.toString() } satisfies Zenodo.File,
  }
}

export const PreprintReviewToTitle = ({ content, preprint }: Pick<PreprintReview, 'content' | 'preprint'>) =>
  plainText`${content._tag === 'Structured' ? 'Structured ' : ''}PREreview of “${preprint.title}”`.toString()

const PreprintReviewToMetadata = (
  { persona, anonymousAuthors, club, language, license, requested, preprint, publicationDate, content }: PreprintReview,
  reviewHtml: Html,
  url: URL,
): Zenodo.Draft['metadata'] & { readonly description: string } => ({
  resource_type: { id: 'publication-peerreview' },
  title: PreprintReviewToTitle({ content, preprint }),
  creators: [
    Match.valueTags(persona, {
      PublicPersona: (persona): Creator => ({
        person_or_org: {
          type: 'personal',
          family_name: persona.displayName,
          identifiers: [{ scheme: 'orcid', identifier: persona.orcidId }],
        },
      }),
      PseudonymPersona: (persona): Creator => ({ person_or_org: { type: 'personal', family_name: persona.pseudonym } }),
    }),
    ...(anonymousAuthors > 0 ? [otherAuthorsCreator(anonymousAuthors)] : []),
  ],
  ...Option.match(club, {
    onNone: () => ({}),
    onSome: club => ({
      contributors: [{ person_or_org: { type: 'organizational', name: club.name }, role: { id: 'researchgroup' } }],
    }),
  }),
  description: html`<p>
      <strong
        >This Zenodo record is a permanently preserved version of a
        ${content._tag === 'Structured' ? 'Structured ' : ''}PREreview. You can view the complete PREreview at
        <a href="${url.href}">${url.href}</a>.</strong
      >
    </p>

    ${reviewHtml}`.toString(),
  ...Option.match(language, {
    onNone: () => ({}),
    onSome: language => ({ languages: [{ id: iso6391To3(language) }] }),
  }),
  publisher: 'Zenodo',
  publication_date: publicationDate.toString(),
  rights: [{ id: license === 'CC-BY-4.0' ? 'cc-by-4.0' : 'cc0-1.0' }],
  ...pipe(
    [requested ? 'Requested PREreview' : undefined, content._tag === 'Structured' ? 'Structured PREreview' : undefined],
    Array.filter(subject => subject !== undefined),
    Array.match({
      onEmpty: () => ({}),
      onNonEmpty: subjects => ({ subjects: Array.map(subjects, subject => ({ subject })) }),
    }),
  ),
  related_identifiers: [
    {
      ...toExternalIdentifier(preprint.id),
      relation_type: { id: 'reviews' },
      resource_type: { id: 'publication-preprint' },
    },
    {
      identifier: url.href,
      scheme: 'url',
      relation_type: { id: 'isidenticalto' },
      resource_type: { id: 'publication-peerreview' },
    },
  ],
})

const PreprintReviewToHtml = (review: PreprintReview): Html => {
  const locale = Option.match(Option.filter(review.language, isUserSelectableLanguage), {
    onNone: () => DefaultLocale,
    onSome: getLocaleForLanguage,
  })

  return html`${Match.valueTags(review.content, {
    Full: ({ text }) => text,
    Structured: ({ questions }) => renderStructuredQuestions(questions, locale),
  })}${renderCompetingInterests(review, locale)}${renderUseOfAi(review, locale)}`
}

type StructuredQuestions = Extract<PreprintReview['content'], { _tag: 'Structured' }>['questions']

const hasOtherAuthors = (review: PreprintReview) => review.anonymousAuthors > 0

const renderCompetingInterests = (review: PreprintReview, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return Match.valueTags(review.competingInterests, {
    Yes: ({ comment }) => html`
      <h2>${t('competingInterests')()}</h2>
      <p>${comment}</p>
    `,
    No: () => html`
      <h2>${t('competingInterests')()}</h2>
      <p>${hasOtherAuthors(review) ? t('competingInterestsAuthorsNo')() : t('competingInterestsNo')()}</p>
    `,
    NotAnswered: () => '',
  })
}

const renderUseOfAi = (review: PreprintReview, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return Match.valueTags(review.useOfAi, {
    Yes: ({ comment }) => html`
      <h2>${t('useOfAi')()}</h2>
      <p>${hasOtherAuthors(review) ? t('aiIdeasAuthorsStatement')() : t('aiIdeasStatement')()}</p>
      ${Option.match(comment, { onNone: () => '', onSome: comment => html`<p>${comment}</p>` })}
    `,
    No: () => html`
      <h2>${t('useOfAi')()}</h2>
      <p>${hasOtherAuthors(review) ? t('noAiIdeasAuthorsStatement')() : t('noAiIdeasStatement')()}</p>
    `,
    NotAnswered: () => '',
  })
}

const renderStructuredQuestions = (questions: StructuredQuestions, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return html`<dl>
    ${renderQuestion(
      t('doesIntroductionExplain')(),
      { yes: t('yes'), partly: t('partly'), no: t('no'), skip: t('iDoNotKnow') }[
        questions.introductionMatches.answer
      ](),
      questions.introductionMatches.comment,
    )}
    ${renderQuestion(
      t('methodsWellSuited')(),
      {
        'highly-inappropriate': t('methodsHighlyInappropriate'),
        'somewhat-inappropriate': t('methodsSomewhatInappropriate'),
        neither: t('methodsNeitherAppropriateNorInappropriate'),
        'somewhat-appropriate': t('methodsSomewhatAppropriate'),
        'highly-appropriate': t('methodsHighlyAppropriate'),
        skip: t('iDoNotKnow'),
      }[questions.methodsAppropriate.answer](),
      questions.methodsAppropriate.comment,
    )}
    ${renderQuestion(
      t('conclusionsSupported')(),
      {
        'highly-unsupported': t('conclusionsHighlyUnsupported'),
        'somewhat-unsupported': t('conclusionsSomewhatUnsupported'),
        neither: t('conclusionsNeitherSupportedNorUnsupported'),
        'somewhat-supported': t('conclusionsSomewhatSupported'),
        'highly-supported': t('conclusionsHighlySupported'),
        skip: t('iDoNotKnow'),
      }[questions.conclusionsSupported.answer](),
      questions.conclusionsSupported.comment,
    )}
    ${renderQuestion(
      t('dataPresentationWellSuited')(),
      {
        'highly-inappropriate-or-unclear': t('highlyInappropriate'),
        'somewhat-inappropriate-or-unclear': t('somewhatInappropriate'),
        neither: t('neitherAppropriateOrClear'),
        'somewhat-appropriate-and-clear': t('somewhatAppropriate'),
        'highly-appropriate-and-clear': t('highlyAppropriateAndClear'),
        skip: t('iDoNotKnow'),
      }[questions.dataPresentation.answer](),
      questions.dataPresentation.comment,
    )}
    ${renderQuestion(
      t('clearDiscussion')(),
      {
        'very-unclearly': t('veryUnclearly'),
        'somewhat-unclearly': t('somewhatUnclearly'),
        neither: t('neitherClearlyNorUnclearly'),
        'somewhat-clearly': t('somewhatClearly'),
        'very-clearly': t('veryClearly'),
        skip: t('iDoNotKnow'),
      }[questions.findingsNextSteps.answer](),
      questions.findingsNextSteps.comment,
    )}
    ${renderQuestion(
      t('advanceKnowledge')(),
      {
        'not-at-all': t('advanceKnowledgeNotAtAllLikely'),
        not: t('advanceKnowledgeNotLikely'),
        moderately: t('advanceKnowledgeModeratelyLikely'),
        somewhat: t('advanceKnowledgeSomewhatLikely'),
        highly: t('advanceKnowledgeHighlyLikely'),
        skip: t('iDoNotKnow'),
      }[questions.advancingKnowledge.answer](),
      questions.advancingKnowledge.comment,
    )}
    ${renderQuestion(
      t('benefitFromEditing')(),
      { no: t('no'), yes: t('yes') }[questions.languageEditing.answer](),
      questions.languageEditing.comment,
    )}
    ${renderQuestion(
      t('wouldRecommend')(),
      {
        no: t('wouldRecommendNo'),
        'yes-but': t('wouldRecommendYesImproved'),
        yes: t('wouldRecommendYes'),
      }[questions.wouldRecommend.answer](),
      questions.wouldRecommend.comment,
    )}
    ${renderQuestion(
      t('readyForAttention')(),
      {
        'no-need-major-revision': t('readyForAttentionNo'),
        'yes-needs-minor-changes': t('readyForAttentionMinorChanges'),
        'yes-as-is': t('readyForAttentionYes'),
      }[questions.readyForAttention.answer](),
      questions.readyForAttention.comment,
    )}
  </dl>`
}

const renderQuestion = (question: Html, answer: Html, comment: Option.Option<NonEmptyString>) => html`
  <div>
    <dt>${question}</dt>
    <dd>${answer}</dd>
    ${Option.match(comment, { onNone: () => '', onSome: comment => html`<dd>${comment}</dd>` })}
  </div>
`

const otherAuthorsCreator = (count: number): Creator => ({
  person_or_org: { type: 'personal', family_name: `${count} other author${count === 1 ? '' : 's'}` },
})

const PreprintReviewToCustomFields = ({ subjects }: PreprintReview) =>
  Array.match(subjects, {
    onEmpty: () => ({}),
    onNonEmpty: subjects => ({
      'legacy:subjects': Array.map(subjects, ({ id, name }) => ({ term: name, identifier: id.href, scheme: 'url' })),
    }),
  })

const toExternalIdentifier = pipe(
  Match.type<Preprints.IndeterminatePreprintId>(),
  Match.tag('KtisisPreprintId', preprint => ({ scheme: 'handle', identifier: preprint.value })),
  Match.tag('PhilsciPreprintId', preprint => ({
    scheme: 'url',
    identifier: `https://philsci-archive.pitt.edu/${preprint.value}/`,
  })),
  Match.when(Preprints.hasDoi, preprint => ({ scheme: 'doi', identifier: preprint.value })),
  Match.exhaustive,
)
