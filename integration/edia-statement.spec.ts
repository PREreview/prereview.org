import { expect, test } from './base.ts'

test('can read the EDIA statement', async ({ fetch, page }) => {
  await page.goto('/', { waitUntil: 'commit' })

  fetch.getOnce({
    url: 'https://cdn.contentful.com/spaces/spaceId/environments/environmentId/entries',
    query: { content_type: 'page', limit: '1', 'fields.slug': 'edia-statement', locale: '*', include: '10' },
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
              title: { 'en-US': 'EDIA Statement' },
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
                          value: 'The EDIA statement.',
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

  await page.getByRole('link', { name: 'EDIA Statement' }).click()

  await expect(page.getByRole('main')).toContainText('The EDIA statement.')
  await expect(page.getByRole('link', { name: 'EDIA Statement' })).toHaveAttribute('aria-current', 'page')
})
