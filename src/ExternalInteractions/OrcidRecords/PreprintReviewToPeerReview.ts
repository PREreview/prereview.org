import { Match, pipe, Schema } from 'effect'
import * as Preprints from '../../Domain/Preprints/index.ts'
import type { Orcid } from '../../ExternalApis/index.ts'
import { type Html, plainText } from '../../html.ts'
import { Doi, Handle } from '../../types/index.ts'

export interface PreprintReview {
  readonly doi: Doi.Doi
  readonly publicationDate: Temporal.PlainDate
  readonly preprint: {
    readonly id: Preprints.IndeterminatePreprintId
    readonly title?: Html
    readonly url?: URL
  }
}

export const PreprintReviewToPeerReview = (review: PreprintReview, url: URL): Orcid.PeerReviewInput => {
  const subjectExternalIdentifier = toSubjectIdentifier(review.preprint.id)

  return {
    reviewerRole: 'reviewer',
    reviewIdentifiers: { externalId: [{ type: 'doi', value: review.doi, relationship: 'self' }] },
    reviewUrl: url,
    reviewType: 'review',
    reviewCompletionDate: review.publicationDate,
    reviewGroupId: 'orcid-generated:prereview',
    subjectExternalIdentifier,
    ...(isPreprintId(review.preprint.id) ? { subjectContainerName: Preprints.getServerName(review.preprint.id) } : {}),
    subjectType: 'preprint',
    ...(review.preprint.title === undefined
      ? {}
      : { subjectName: { title: plainText(review.preprint.title).toString() } }),
    subjectUrl: review.preprint.url ?? subjectExternalIdentifier.url,
    conveningOrganization: {
      name: 'PREreview',
      address: { city: 'Portland', country: 'US' },
      disambiguatedOrganization: {
        disambiguatedOrganizationIdentifier: 'https://ror.org/00d496d44',
        disambiguationSource: 'ROR',
      },
    },
  }
}

const isPreprintId = Schema.is(Preprints.PreprintId)

const toSubjectIdentifier = pipe(
  Match.type<Preprints.IndeterminatePreprintId>(),
  Match.withReturnType<NonNullable<Orcid.PeerReviewInput['subjectExternalIdentifier']> & { readonly url: URL }>(),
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
