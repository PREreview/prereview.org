import { ZenodoDatasetId } from '../../../src/Domain/Datasets/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/RequestAReviewPage/UnknownPreprintOrDatasetPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.UnknownPreprintOrDatasetPage(
    new ZenodoDatasetId({ value: Doi('10.5281/zenodo.10779310') }),
    DefaultLocale,
  )

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
