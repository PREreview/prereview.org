import { expect, test } from './base.ts'

test('can read about Clubs', async ({ fetch, javaScriptEnabled, page }) => {
  const menu = page.getByRole(javaScriptEnabled ? 'button' : 'link', { name: 'Menu' })

  await page.goto('/', { waitUntil: 'domcontentloaded' })

  fetch.getOnce({
    url: 'https://content.prereview.org/ghost/api/content/pages/64637b4c07fb34a92c7f84ec/',
    query: { key: 'key' },
    response: { body: { pages: [{ html: '<p>Some information about clubs.</p>' }] } },
  })

  await menu.click()
  await page.getByRole('link', { name: 'Clubs', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Some information about clubs.')

  if (javaScriptEnabled) {
    await menu.click()

    await expect(page.getByRole('link', { name: 'Clubs' })).toHaveAttribute('aria-current', 'page')
  }
})
