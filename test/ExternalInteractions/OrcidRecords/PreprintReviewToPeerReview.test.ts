import * as Preprints from '../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../src/ExternalInteractions/OrcidRecords/PreprintReviewToPeerReview.ts'
import { html } from '../../../src/html.ts'
import { Doi } from '../../../src/types/index.ts'
import { describe, expect, test } from '../../vitest.ts'

const url = new URL('https://prereview.org/reviews/24540607')

describe('with a preprint that has a DOI', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    preprint: {
      id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/2026.11.01.123456') }),
      title: html`The <i>title</i> of the preprint`,
      url: new URL('https://www.biorxiv.org/content/10.1101/2026.11.01.123456v1'),
    },
  } satisfies _.PreprintReview

  test('turns it into a peer review', () => {
    const actual = _.PreprintReviewToPeerReview(review, url)

    expect(actual).toStrictEqual({
      reviewerRole: 'reviewer',
      reviewIdentifiers: { externalId: [{ type: 'doi', value: '10.5281/zenodo.24540607', relationship: 'self' }] },
      reviewUrl: url,
      reviewType: 'review',
      reviewCompletionDate: Temporal.PlainDate.from('2026-12-01'),
      reviewGroupId: 'orcid-generated:prereview',
      subjectExternalIdentifier: {
        type: 'doi',
        value: '10.1101/2026.11.01.123456',
        url: new URL('https://doi.org/10.1101/2026.11.01.123456'),
        relationship: 'self',
      },
      subjectContainerName: 'bioRxiv',
      subjectType: 'preprint',
      subjectName: { title: 'The title of the preprint' },
      subjectUrl: new URL('https://www.biorxiv.org/content/10.1101/2026.11.01.123456v1'),
      conveningOrganization: {
        name: 'PREreview',
        address: { city: 'Portland', country: 'US' },
        disambiguatedOrganization: {
          disambiguatedOrganizationIdentifier: 'https://ror.org/00d496d44',
          disambiguationSource: 'ROR',
        },
      },
    } satisfies typeof actual)
  })
})

describe('with a preprint that has a handle', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    preprint: {
      id: new Preprints.KtisisPreprintId({ value: '20.500.14279/92388.2' }),
      title: html`The title of the preprint`,
      url: new URL('https://ktisis.cut.ac.cy/handle/20.500.14279/92388.2'),
    },
  } satisfies _.PreprintReview

  test('identifies the preprint by its handle', () => {
    const actual = _.PreprintReviewToPeerReview(review, url)

    expect(actual.subjectExternalIdentifier).toStrictEqual({
      type: 'handle',
      value: '20.500.14279/92388.2',
      url: new URL('https://hdl.handle.net/20.500.14279/92388.2'),
      relationship: 'self',
    })
    expect(actual.subjectContainerName).toStrictEqual('Ktisis')
  })
})

describe('with a preprint on PhilSci-Archive', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    preprint: {
      id: new Preprints.PhilsciPreprintId({ value: 21986 }),
      title: html`The title of the preprint`,
      url: new URL('https://philsci-archive.pitt.edu/21986/'),
    },
  } satisfies _.PreprintReview

  test('identifies the preprint by its URL', () => {
    const actual = _.PreprintReviewToPeerReview(review, url)

    expect(actual.subjectExternalIdentifier).toStrictEqual({
      type: 'uri',
      value: 'https://philsci-archive.pitt.edu/21986/',
      url: new URL('https://philsci-archive.pitt.edu/21986/'),
      relationship: 'self',
    })
    expect(actual.subjectContainerName).toStrictEqual('PhilSci-Archive')
  })
})

describe('with a withdrawn preprint, without a URL', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    preprint: {
      id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/2026.11.01.123456') }),
      title: html`The title of the preprint`,
    },
  } satisfies _.PreprintReview

  test('uses its identifier for the URL', () => {
    const actual = _.PreprintReviewToPeerReview(review, url)

    expect(actual).toMatchObject({
      subjectContainerName: 'bioRxiv',
      subjectName: { title: 'The title of the preprint' },
      subjectUrl: new URL('https://doi.org/10.1101/2026.11.01.123456'),
    })
  })
})

describe('with a preprint that is no longer available', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    preprint: {
      id: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/2026.11.01.123456') }),
    },
  } satisfies _.PreprintReview

  test('fills in what it can', () => {
    const actual = _.PreprintReviewToPeerReview(review, url)

    expect(actual.subjectExternalIdentifier).toStrictEqual({
      type: 'doi',
      value: '10.1101/2026.11.01.123456',
      url: new URL('https://doi.org/10.1101/2026.11.01.123456'),
      relationship: 'self',
    })
    expect(actual.subjectUrl).toStrictEqual(new URL('https://doi.org/10.1101/2026.11.01.123456'))
    expect(actual).not.toHaveProperty('subjectContainerName')
    expect(actual).not.toHaveProperty('subjectName')
  })
})
