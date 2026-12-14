import { DefaultLocale } from '../../../src/locales/index.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/RequestAReviewPage/UnsupportedHandlePage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const content = await showPage(_.UnsupportedHandlePage(DefaultLocale))

  await expect(content).toHaveScreenshot()
})
