import { KtisisPreprintId } from '../../src/Domain/Preprints/index.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { createUnknownKtisisPreprintPage } from '../../src/WebApp/review-a-preprint-page/unknown-ktisis-preprint-page.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = createUnknownKtisisPreprintPage(new KtisisPreprintId({ value: '20.500.14279/94959' }), DefaultLocale)

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
