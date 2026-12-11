import { BiorxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { WithdrawnPreprintPage } from '../../../src/WebApp/RequestAReviewFlow/RequestAReviewOfThisPreprintPage/WithdrawnPreprintPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = WithdrawnPreprintPage({
    preprint: new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
