import { Option } from 'effect'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/CreateRecordForPreprintReview/PreprintReviewToZenodoRecord.ts'
import { html, rawHtml } from '../../../../src/html.ts'
import { translate } from '../../../../src/locales/index.ts'
import { Doi, Name, NonEmptyString, OrcidId, Pseudonym, Slug, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, test } from '../../../vitest.ts'

const url = new URL('https://prereview.org/reviews/24540607')

describe('with everything', () => {
  const review = {
    persona: new Prereviewers.PublicPersona({
      name: Option.some(Name.Name('Josiah Carberry')),
      orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
    }),
    anonymousAuthors: 2,
    club: Option.some({
      id: Uuid.Uuid('6a7b8e2e-3f7b-4ac0-9f3e-9d6a2a1e4c5d'),
      language: 'en',
      name: Name.Name('ASAPbio Metabolism Crowd'),
      slug: Slug.Slug('asapbio-metabolism'),
    }),
    language: Option.some('en'),
    content: {
      _tag: 'Structured',
      questions: {
        introductionMatches: { answer: 'yes', comment: Option.some(NonEmptyString.NonEmptyString('A comment')) },
        methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
        conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
        dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
        findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
        advancingKnowledge: { answer: 'highly', comment: Option.none() },
        languageEditing: { answer: 'no', comment: Option.none() },
        wouldRecommend: { answer: 'yes', comment: Option.none() },
        readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
      },
    },
    competingInterests: { _tag: 'Yes', comment: NonEmptyString.NonEmptyString('Some competing interests') },
    useOfAi: { _tag: 'Yes', comment: Option.some(NonEmptyString.NonEmptyString('Some use of AI')) },
    license: 'CC-BY-4.0',
    requested: true,
    preprint: {
      id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/2026.09.01.748474') }),
      title: html`A <i>preprint</i> title`,
    },
    subjects: [
      { id: new URL('https://openalex.org/T10001'), name: Name.Name('Some topic') },
      { id: new URL('https://openalex.org/fields/13'), name: Name.Name('Some field') },
    ],
    publicationDate: Temporal.PlainDate.from('2026-12-16'),
  } satisfies _.PreprintReview

  test('creates the metadata', () => {
    const { metadata, file } = _.PreprintReviewToZenodoRecord(review, url)

    expect({ ...metadata, description: undefined }).toStrictEqual({
      resource_type: { id: 'publication-peerreview' },
      title: 'Structured PREreview of “A preprint title”',
      creators: [
        {
          person_or_org: {
            type: 'personal',
            family_name: 'Josiah Carberry',
            identifiers: [{ scheme: 'orcid', identifier: '0000-0002-1825-0097' }],
          },
        },
        { person_or_org: { type: 'personal', family_name: '2 other authors' } },
      ],
      contributors: [
        {
          person_or_org: { type: 'organizational', name: 'ASAPbio Metabolism Crowd' },
          role: { id: 'researchgroup' },
        },
      ],
      description: undefined,
      languages: [{ id: 'eng' }],
      publisher: 'Zenodo',
      publication_date: '2026-12-16',
      rights: [{ id: 'cc-by-4.0' }],
      subjects: [{ subject: 'Requested PREreview' }, { subject: 'Structured PREreview' }],
      related_identifiers: [
        {
          identifier: '10.1101/2026.09.01.748474',
          scheme: 'doi',
          relation_type: { id: 'reviews' },
          resource_type: { id: 'publication-preprint' },
        },
        {
          identifier: 'https://prereview.org/reviews/24540607',
          scheme: 'url',
          relation_type: { id: 'isidenticalto' },
          resource_type: { id: 'publication-peerreview' },
        },
      ],
    })
    expect(rawHtml(metadata.description)).toStrictEqual(html`
      <p>
        <strong>
          This Zenodo record is a permanently preserved version of a Structured PREreview. You can view the complete
          PREreview at <a href="https://prereview.org/reviews/24540607">https://prereview.org/reviews/24540607</a>.
        </strong>
      </p>

      ${rawHtml(file.content)}
    `)
  })

  test('creates the custom fields', () => {
    const { customFields } = _.PreprintReviewToZenodoRecord(review, url)

    expect(customFields).toStrictEqual({
      'legacy:subjects': [
        { term: 'Some topic', identifier: 'https://openalex.org/T10001', scheme: 'url' },
        { term: 'Some field', identifier: 'https://openalex.org/fields/13', scheme: 'url' },
      ],
    })
  })

  test('creates the file', () => {
    const { file } = _.PreprintReviewToZenodoRecord(review, url)
    const t = translate('en-US', 'write-review')

    expect(file.name).toStrictEqual('review.html')
    expect(file.content).toContain(t('doesIntroductionExplain')())
    expect(file.content).toContain('A comment')
    expect(file.content).toContain(t('methodsHighlyAppropriate')())
    expect(file.content).toContain(t('readyForAttentionYes')())
    expect(file.content).toContain('Some competing interests')
    expect(file.content).toContain(t('aiIdeasAuthorsStatement')())
    expect(file.content).toContain('Some use of AI')
  })
})

describe('with the minimum', () => {
  const review = {
    persona: new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') }),
    anonymousAuthors: 0,
    club: Option.none(),
    language: Option.none(),
    content: { _tag: 'Full', text: html`<p>Some review.</p>` },
    competingInterests: { _tag: 'No' },
    useOfAi: { _tag: 'No' },
    license: 'CC0-1.0',
    requested: false,
    preprint: {
      id: new Preprints.PhilsciPreprintId({ value: 22206 }),
      title: html`A preprint title`,
    },
    subjects: [],
    publicationDate: Temporal.PlainDate.from('2026-12-16'),
  } satisfies _.PreprintReview

  test('creates the metadata', () => {
    const { metadata } = _.PreprintReviewToZenodoRecord(review, url)

    expect({ ...metadata, description: undefined }).toStrictEqual({
      resource_type: { id: 'publication-peerreview' },
      title: 'PREreview of “A preprint title”',
      creators: [{ person_or_org: { type: 'personal', family_name: 'Orange Panda' } }],
      description: undefined,
      publisher: 'Zenodo',
      publication_date: '2026-12-16',
      rights: [{ id: 'cc0-1.0' }],
      related_identifiers: [
        {
          identifier: 'https://philsci-archive.pitt.edu/22206/',
          scheme: 'url',
          relation_type: { id: 'reviews' },
          resource_type: { id: 'publication-preprint' },
        },
        {
          identifier: 'https://prereview.org/reviews/24540607',
          scheme: 'url',
          relation_type: { id: 'isidenticalto' },
          resource_type: { id: 'publication-peerreview' },
        },
      ],
    })
  })

  test('creates the custom fields', () => {
    const { customFields } = _.PreprintReviewToZenodoRecord(review, url)

    expect(customFields).toStrictEqual({})
  })

  test('creates the file', () => {
    const { file } = _.PreprintReviewToZenodoRecord(review, url)
    const t = translate('en-US', 'write-review')

    expect(rawHtml(file.content)).toStrictEqual(html`
      <p>Some review.</p>
      <h2>${t('competingInterests')()}</h2>
      <p>${t('competingInterestsNo')()}</p>

      <h2>${t('useOfAi')()}</h2>
      <p>${t('noAiIdeasStatement')()}</p>
    `)
  })
})

test('uses the language of the review', () => {
  const { file } = _.PreprintReviewToZenodoRecord(
    {
      persona: new Prereviewers.PseudonymPersona({ pseudonym: Pseudonym.Pseudonym('Orange Panda') }),
      anonymousAuthors: 0,
      club: Option.none(),
      language: Option.some('pt'),
      content: { _tag: 'Full', text: html`<p>Alguma avaliação.</p>` },
      competingInterests: { _tag: 'No' },
      useOfAi: { _tag: 'NotAnswered' },
      license: 'CC-BY-4.0',
      requested: false,
      preprint: {
        id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/2026.09.01.748474') }),
        title: html`A preprint title`,
      },
      subjects: [],
      publicationDate: Temporal.PlainDate.from('2026-12-16'),
    },
    url,
  )

  expect(file.content).toContain(translate('pt-BR', 'write-review', 'competingInterestsNo')())
})
