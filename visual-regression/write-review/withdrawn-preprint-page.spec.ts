import { BiorxivPreprintId } from '../../src/Domain/Preprints/index.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { writeReviewMatch } from '../../src/routes.ts'
import { Doi } from '../../src/types/Doi.ts'
import { withdrawnPreprintPage } from '../../src/WebApp/write-review/withdrawn-preprint-page.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = withdrawnPreprintPage(
    new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
    writeReviewMatch.formatter,
    DefaultLocale,
  )

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
