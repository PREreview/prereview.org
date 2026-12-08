import { test as baseTest, canLogIn, expect, usePostgresDB } from './base.ts'

const test = baseTest.extend(usePostgresDB)

test.extend(canLogIn)('can request a review', async ({ baseURL, page, request }) => {
  await request.post('/inbox', {
    failOnStatusCode: true,
    data: {
      '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
      actor: {
        id: 'https://orcid.org/0000-0002-1825-0097',
        name: 'Josiah Carberry',
        type: 'Person',
      },
      id: 'urn:uuid:0370c0fb-bb78-4a9b-87f5-bed307a509dd',
      object: {
        id: 'https://research-organisation.org/repository/preprint/201203/421/',
        'ietf:cite-as': 'https://doi.org/10.1101/2023.02.28.529746',
        type: ['Page', 'sorg:AboutPage'],
      },
      origin: {
        id: 'https://www.biorxiv.org/',
        inbox: 'https://api.biorxiv.org/coar_inbox/',
        type: 'Service',
      },
      target: {
        id: `${baseURL}/`,
        inbox: `${baseURL}/inbox/`,
        type: 'Service',
      },
      type: ['Offer', 'coar-notify:ReviewAction'],
    },
  })

  await expect(async () => {
    await page.goto('/', { waitUntil: 'commit' })

    await expect(page.getByRole('region', { name: 'Recent review requests' })).toContainText(
      'A conserved local structural motif controls the kinetics of PTP1B catalysis',
    )
    await expect(page.getByRole('region', { name: 'Recent review requests' })).toContainText(
      'Molecular BiologyImmunology',
    )
  }).toPass()
})

test.extend(canLogIn)('can request a review of a dataset', async ({ baseURL, page, request }) => {
  await request.post('/inbox', {
    failOnStatusCode: true,
    data: {
      '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
      actor: {
        id: 'https://orcid.org/0000-0002-1825-0097',
        name: 'Josiah Carberry',
        type: 'Person',
      },
      id: 'urn:uuid:2a1f3c6e-8d4b-4f7a-9c2e-5b6d7e8f9a0b',
      object: {
        id: 'https://datadryad.org/dataset/doi:10.5061/dryad.wstqjq2n3',
        'ietf:cite-as': 'https://doi.org/10.5061/dryad.wstqjq2n3',
        type: ['Page', 'sorg:AboutPage'],
      },
      origin: {
        id: 'https://datadryad.org/',
        inbox: 'https://datadryad.org/inbox/',
        type: 'Service',
      },
      target: {
        id: `${baseURL}/`,
        inbox: `${baseURL}/inbox/`,
        type: 'Service',
      },
      type: ['Offer', 'coar-notify:ReviewAction'],
    },
  })

  await expect(async () => {
    await page.goto('/', { waitUntil: 'commit' })

    await expect(page.getByRole('region', { name: 'Recent review requests' })).toContainText(
      'Metadata collected from 500 articles in the field of ecology and evolution',
    )
    await expect(page.getByRole('region', { name: 'Recent review requests' })).toContainText(
      'Statistics, Probability and UncertaintyInformation Systems and ManagementInformation Systems',
    )
  }).toPass()
})

test.extend(canLogIn)('can request a review of a dataset on Zenodo', async ({ baseURL, page, request }) => {
  await request.post('/inbox', {
    failOnStatusCode: true,
    data: {
      '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
      actor: {
        id: 'https://orcid.org/0000-0002-1825-0097',
        name: 'Josiah Carberry',
        type: 'Person',
      },
      id: 'urn:uuid:7c0e3f52-1d9a-4b6e-8f2d-3a4b5c6d7e8f',
      object: {
        id: 'https://zenodo.org/record/7045882',
        'ietf:cite-as': 'https://doi.org/10.5281/zenodo.7045882',
        type: ['Page', 'sorg:AboutPage'],
      },
      origin: {
        id: 'https://zenodo.org/',
        inbox: 'https://zenodo.org/inbox/',
        type: 'Service',
      },
      target: {
        id: `${baseURL}/`,
        inbox: `${baseURL}/inbox/`,
        type: 'Service',
      },
      type: ['Offer', 'coar-notify:ReviewAction'],
    },
  })

  await expect(async () => {
    await page.goto('/', { waitUntil: 'commit' })

    await expect(page.getByRole('region', { name: 'Recent review requests' })).toContainText(
      'Survey responses on open research practices',
    )
  }).toPass()
})
