import * as Datasets from '../../Domain/Datasets/index.ts'
import type { Orcid } from '../../ExternalApis/index.ts'
import { type Html, plainText } from '../../html.ts'
import { Doi } from '../../types/index.ts'

export interface DatasetReview {
  readonly doi: Doi.Doi
  readonly publicationDate: Temporal.PlainDate
  readonly dataset: {
    readonly id: Datasets.DatasetId
    readonly title: Html
    readonly url: URL
  }
}

export const DatasetReviewToPeerReview = (review: DatasetReview, url: URL): Orcid.PeerReviewInput => ({
  reviewerRole: 'reviewer',
  reviewIdentifiers: { externalId: [{ type: 'doi', value: review.doi, relationship: 'self' }] },
  reviewUrl: url,
  reviewType: 'review',
  reviewCompletionDate: review.publicationDate,
  reviewGroupId: 'orcid-generated:prereview',
  subjectExternalIdentifier: {
    type: 'doi',
    value: review.dataset.id.value,
    url: Doi.toUrl(review.dataset.id.value),
    relationship: 'self',
  },
  subjectContainerName: Datasets.getRepositoryName(review.dataset.id),
  subjectType: 'data-set',
  subjectName: { title: plainText(review.dataset.title).toString() },
  subjectUrl: review.dataset.url,
  conveningOrganization: {
    name: 'PREreview',
    address: { city: 'Portland', country: 'US' },
    disambiguatedOrganization: {
      disambiguatedOrganizationIdentifier: 'https://ror.org/00d496d44',
      disambiguationSource: 'ROR',
    },
  },
})
