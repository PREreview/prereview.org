import { DefaultLocale } from '../../src/locales/index.ts'
import { unsupportedHandlePage } from '../../src/WebApp/review-a-preprint-page/unsupported-handle-page.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const content = await showPage(unsupportedHandlePage(DefaultLocale))

  await expect(content).toHaveScreenshot()
})
