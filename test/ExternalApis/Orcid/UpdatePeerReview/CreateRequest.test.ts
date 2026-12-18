import { Effect, Redacted, Tuple } from 'effect'
import { HttpBody } from 'effect/http'
import { Orcid } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalApis/Orcid/UpdatePeerReview/CreateRequest.ts'
import { describe, expect, it } from '../../../vitest.ts'
import * as fc from '../fc.ts'

const peerReview: Orcid.PeerReviewInput = {
  reviewerRole: 'reviewer',
  reviewIdentifiers: { externalId: [{ type: 'doi', value: '10.5281/zenodo.16793949', relationship: 'self' }] },
  reviewUrl: new URL('https://prereview.org/reviews/16793949'),
  reviewType: 'review',
  reviewCompletionDate: Temporal.PlainDate.from('2025-08-01'),
  reviewGroupId: 'orcid-generated:prereview',
  subjectExternalIdentifier: {
    type: 'doi',
    value: '10.1101/2025.07.01.123456',
    url: new URL('https://doi.org/10.1101/2025.07.01.123456'),
    relationship: 'self',
  },
  subjectContainerName: 'bioRxiv',
  subjectType: 'preprint',
  subjectName: { title: 'The title of the preprint' },
  subjectUrl: new URL('https://doi.org/10.1101/2025.07.01.123456'),
  conveningOrganization: {
    name: 'PREreview',
    address: { city: 'Portland', country: 'US' },
    disambiguatedOrganization: {
      disambiguatedOrganizationIdentifier: 'https://ror.org/00d496d44',
      disambiguationSource: 'ROR',
    },
  },
}

describe('CreateRequest', () => {
  it.effect.prop(
    'creates a PUT request',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode, peerReview)

        expect(actual.method).toStrictEqual('PUT')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the URL',
    [
      fc
        .tuple(fc.orcidApi(), fc.orcidId(), fc.integer({ min: 1 }))
        .map(([orcidApi, orcidId, putCode]) =>
          Tuple.make(orcidApi, orcidId, putCode, `${orcidApi.origin.origin}/v3.0/${orcidId}/peer-review/${putCode}`),
        ),
      fc.redacted(fc.string()),
    ],
    ([[orcidApi, orcidId, putCode, expected], accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode, peerReview)

        expect(actual.url).toStrictEqual(expected)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the Accept header',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode, peerReview)

        expect(actual.headers['accept']).toStrictEqual('application/json')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    "sets the Authorization header to the PREreviewer's access token",
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode, peerReview)

        expect(actual.headers['authorization']).toStrictEqual(`Bearer ${Redacted.value(accessToken)}`)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the body, including the put-code',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode, peerReview)

        expect(actual.body).toStrictEqual(
          HttpBody.jsonUnsafe({
            'reviewer-role': 'reviewer',
            'review-identifiers': {
              'external-id': [
                {
                  'external-id-type': 'doi',
                  'external-id-value': '10.5281/zenodo.16793949',
                  'external-id-relationship': 'self',
                },
              ],
            },
            'review-url': 'https://prereview.org/reviews/16793949',
            'review-type': 'review',
            'review-completion-date': { year: { value: '2025' }, month: { value: '08' }, day: { value: '01' } },
            'review-group-id': 'orcid-generated:prereview',
            'subject-external-identifier': {
              'external-id-type': 'doi',
              'external-id-value': '10.1101/2025.07.01.123456',
              'external-id-url': { value: 'https://doi.org/10.1101/2025.07.01.123456' },
              'external-id-relationship': 'self',
            },
            'subject-container-name': 'bioRxiv',
            'subject-type': 'preprint',
            'subject-name': { title: { value: 'The title of the preprint' } },
            'subject-url': 'https://doi.org/10.1101/2025.07.01.123456',
            'convening-organization': {
              name: 'PREreview',
              address: { city: 'Portland', country: 'US' },
              'disambiguated-organization': {
                'disambiguated-organization-identifier': 'https://ror.org/00d496d44',
                'disambiguation-source': 'ROR',
              },
            },
            'put-code': putCode,
          }),
        )
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )
})
