import { Match, pipe } from 'effect'
import * as Preprints from '../../Domain/Preprints/index.ts'
import type { Orcid } from '../../ExternalApis/index.ts'
import { type Html, plainText } from '../../html.ts'
import { Doi, Handle } from '../../types/index.ts'

export interface PreprintReview {
  readonly doi: Doi.Doi
  readonly publicationDate: Temporal.PlainDate
  readonly preprint: {
    readonly id: Preprints.PreprintId
    readonly title: Html
    readonly url: URL
  }
}

export const PreprintReviewToPeerReview = (review: PreprintReview, url: URL): Orcid.PeerReviewInput => ({
  reviewerRole: 'reviewer',
  reviewIdentifiers: { externalId: [{ type: 'doi', value: review.doi, relationship: 'self' }] },
  reviewUrl: url,
  reviewType: 'review',
  reviewCompletionDate: review.publicationDate,
  reviewGroupId: 'orcid-generated:prereview',
  subjectExternalIdentifier: toSubjectIdentifier(review.preprint.id),
  subjectContainerName: Preprints.getServerName(review.preprint.id),
  subjectType: 'preprint',
  subjectName: { title: plainText(review.preprint.title).toString() },
  subjectUrl: review.preprint.url,
  conveningOrganization: {
    name: 'PREreview',
    address: { city: 'Portland', country: 'US' },
    disambiguatedOrganization: {
      disambiguatedOrganizationIdentifier: 'https://ror.org/00d496d44',
      disambiguationSource: 'ROR',
    },
  },
})

const toSubjectIdentifier = pipe(
  Match.type<Preprints.PreprintId>(),
  Match.withReturnType<NonNullable<Orcid.PeerReviewInput['subjectExternalIdentifier']>>(),
  Match.tag('KtisisPreprintId', ({ value }) => ({
    type: 'handle',
    value,
    url: Handle.toUrl(value),
    relationship: 'self',
  })),
  Match.tag('PhilsciPreprintId', ({ value }) => {
    const url = new URL(`https://philsci-archive.pitt.edu/${value}/`)

    return { type: 'uri', value: url.href, url, relationship: 'self' }
  }),
  Match.orElse(({ value }) => ({ type: 'doi', value, url: Doi.toUrl(value), relationship: 'self' })),
)
