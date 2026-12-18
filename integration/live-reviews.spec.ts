import { expect, test } from './base.ts'

test('can read about Live Reviews', async ({ fetch, javaScriptEnabled, page }) => {
  const menu = page.getByRole(javaScriptEnabled ? 'button' : 'link', { name: 'Menu' })

  await page.goto('/', { waitUntil: 'domcontentloaded' })

  fetch.getOnce({
    url: 'https://content.prereview.org/ghost/api/content/pages/6154aa157741400e8722bb10/',
    query: { key: 'key' },
    response: { body: { pages: [{ html: '<p>Some information about Live Reviews.</p>' }] } },
  })

  await menu.click()
  await page.getByRole('link', { name: 'Live Reviews', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Some information about Live Reviews.')

  if (javaScriptEnabled) {
    await menu.click()

    await expect(page.getByRole('link', { name: 'Live Reviews' })).toHaveAttribute('aria-current', 'page')
  }
})
