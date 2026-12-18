import * as Datasets from '../../../src/Domain/Datasets/index.ts'
import * as _ from '../../../src/ExternalInteractions/OrcidRecords/DatasetReviewToPeerReview.ts'
import { html } from '../../../src/html.ts'
import { Doi } from '../../../src/types/index.ts'
import { describe, expect, test } from '../../vitest.ts'

const url = new URL('https://prereview.org/reviews/bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

describe('DatasetReviewToPeerReview', () => {
  const review = {
    doi: Doi.Doi('10.5281/zenodo.24540607'),
    publicationDate: Temporal.PlainDate.from('2026-12-01'),
    dataset: {
      id: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
      title: html`The <i>title</i> of the dataset`,
      url: new URL('https://datadryad.org/dataset/doi:10.5061/dryad.wstqjq2n3'),
    },
  } satisfies _.DatasetReview

  test('turns it into a peer review', () => {
    const actual = _.DatasetReviewToPeerReview(review, url)

    expect(actual).toStrictEqual({
      reviewerRole: 'reviewer',
      reviewIdentifiers: { externalId: [{ type: 'doi', value: '10.5281/zenodo.24540607', relationship: 'self' }] },
      reviewUrl: url,
      reviewType: 'review',
      reviewCompletionDate: Temporal.PlainDate.from('2026-12-01'),
      reviewGroupId: 'orcid-generated:prereview',
      subjectExternalIdentifier: {
        type: 'doi',
        value: '10.5061/dryad.wstqjq2n3',
        url: new URL('https://doi.org/10.5061/dryad.wstqjq2n3'),
        relationship: 'self',
      },
      subjectContainerName: 'Dryad',
      subjectType: 'data-set',
      subjectName: { title: 'The title of the dataset' },
      subjectUrl: new URL('https://datadryad.org/dataset/doi:10.5061/dryad.wstqjq2n3'),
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
