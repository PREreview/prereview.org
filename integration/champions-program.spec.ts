import { expect, test } from './base.ts'

test('can read about the Champions Program', async ({ fetch, javaScriptEnabled, page }) => {
  const menu = page.getByRole(javaScriptEnabled ? 'button' : 'link', { name: 'Menu' })

  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await menu.click()

  fetch.getOnce({
    url: 'https://content.prereview.org/ghost/api/content/pages/6941ac7207fb34a92c7fbbae/',
    query: { key: 'key' },
    response: { body: { pages: [{ html: '<p>Some information about the Champions Program.</p>' }] } },
  })

  await page.getByRole('link', { name: 'Champions Program', exact: true }).click()

  await expect(page.getByRole('main')).toContainText('Some information about the Champions Program.')
  if (javaScriptEnabled) {
    await menu.click()
    await expect(page.getByRole('link', { name: 'Champions Program', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
  }
})
