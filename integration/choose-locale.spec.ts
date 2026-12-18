import { expect, test } from './base.ts'

test('can choose a locale through picker and path', async ({ fetch, javaScriptEnabled, page }) => {
  const menu = page.getByRole(javaScriptEnabled ? 'button' : 'link', { name: 'Menu' })

  await page.goto('/', { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Open preprint reviews.')

  await page.getByRole('link', { name: 'português (Brasil)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Avaliações abertas de preprints.')

  fetch.getOnce({
    url: 'https://cdn.contentful.com/spaces/spaceId/environments/environmentId/entries',
    query: { content_type: 'page', limit: '1', 'fields.slug': 'about', locale: '*', include: '10' },
    response: {
      body: {
        sys: { type: 'Array' },
        total: 1,
        skip: 0,
        limit: 1,
        items: [
          {
            metadata: { tags: [], concepts: [] },
            sys: {
              space: { sys: { type: 'Link', linkType: 'Space', id: 'dapbmjoaf8gb' } },
              id: '7zDPW858MYfLUInrNhezEj',
              type: 'Entry',
              createdAt: '2026-09-02T14:03:45.474Z',
              updatedAt: '2026-09-02T14:27:17.722Z',
              environment: { sys: { id: 'master', type: 'Link', linkType: 'Environment' } },
              publishedVersion: 22,
              revision: 2,
              contentType: { sys: { type: 'Link', linkType: 'ContentType', id: 'page' } },
            },
            fields: {
              title: { 'en-US': 'About us', 'pt-BR': 'Sobre nós' },
              content: {
                'en-US': {
                  nodeType: 'document',
                  data: {},
                  content: [
                    {
                      nodeType: 'paragraph',
                      data: {},
                      content: [{ nodeType: 'text', value: 'Some information about us.', marks: [], data: {} }],
                    },
                  ],
                },
                'pt-BR': {
                  nodeType: 'document',
                  data: {},
                  content: [
                    {
                      nodeType: 'paragraph',
                      data: {},
                      content: [{ nodeType: 'text', value: 'Algumas informações sobre nós.', marks: [], data: {} }],
                    },
                  ],
                },
              },
            },
          },
        ],
      },
    },
  })

  await menu.click()
  await page.getByRole('link', { name: 'Sobre nós', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Algumas informações sobre nós.')

  await page.goto('/en-us', { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Open preprint reviews.')

  await menu.click()
  await page.getByRole('link', { name: 'About', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Some information about us.')

  await page.goto('/pt-br', { waitUntil: 'domcontentloaded' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Avaliações abertas de preprints.')

  await menu.click()
  await page.getByRole('link', { name: 'Sobre nós', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Algumas informações sobre nós.')

  await page.getByRole('link', { name: 'English (US)' }).click()

  await expect(page.getByRole('main')).toContainText('Some information about us.')
})

test.extend({ locale: 'pt-BR' })('with a Brazilian-Portuguese browser', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Avaliações abertas de preprints.')

  await page.getByRole('link', { name: 'English (US)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Open preprint reviews.')
})

test.extend({ locale: 'pt-PT' })('with a European-Portuguese browser', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Avaliações abertas de preprints.')
  await expect(page.getByRole('link', { name: 'português (Brasil)' })).toHaveAttribute('aria-current', 'true')

  await page.getByRole('link', { name: 'English (US)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Open preprint reviews.')
})

test.extend({ locale: 'is' })('with an Icelandic browser', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' })

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Open preprint reviews.')
  await expect(page.getByRole('link', { name: 'English (US)' })).toHaveAttribute('aria-current', 'true')

  await page.getByRole('link', { name: 'português (Brasil)' }).click()

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Avaliações abertas de preprints.')
})
