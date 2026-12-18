import { expect, test } from './base.ts'

test('can read about people', async ({ fetch, page }) => {
  await page.goto('/', { waitUntil: 'commit' })

  fetch.getOnce({
    url: 'https://content.prereview.org/ghost/api/content/pages/6154aa157741400e8722bb0a/',
    query: { key: 'key' },
    response: { body: { pages: [{ html: '<p>Some information about people.</p>' }] } },
  })

  await page.getByRole('link', { name: 'People' }).click()

  await expect(page.getByRole('main')).toContainText('Some information about people.')
  await expect(page.getByRole('link', { name: 'People' })).toHaveAttribute('aria-current', 'page')
})
