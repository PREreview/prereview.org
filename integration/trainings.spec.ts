import { expect, test } from './base.ts'

test('can read about trainings', async ({ fetch, javaScriptEnabled, page }) => {
  const menu = page.getByRole(javaScriptEnabled ? 'button' : 'link', { name: 'Menu' })

  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await menu.click()

  fetch.getOnce({
    url: 'https://cdn.contentful.com/spaces/spaceId/environments/environmentId/entries',
    query: { content_type: 'page', limit: '1', 'fields.slug': 'trainings', locale: '*', include: '10' },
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
              title: { 'en-US': 'Trainings' },
              content: {
                'en-US': {
                  nodeType: 'document',
                  data: {},
                  content: [
                    {
                      nodeType: 'paragraph',
                      data: {},
                      content: [
                        {
                          nodeType: 'text',
                          value: 'Some information about trainings.',
                          marks: [],
                          data: {},
                        },
                      ],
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

  await page.getByRole('link', { name: 'Trainings' }).click()

  await expect(page.getByRole('main')).toContainText('Some information about trainings.')

  if (javaScriptEnabled) {
    await menu.click()

    await expect(page.getByRole('link', { name: 'Trainings' })).toHaveAttribute('aria-current', 'page')
  }
})
