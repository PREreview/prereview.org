import { DryadDatasetId } from '../../../src/Domain/Datasets/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/RequestAReviewPage/UnknownDatasetPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.UnknownDatasetPage(new DryadDatasetId({ value: Doi('10.5061/dryad.wstqjq2n3') }), DefaultLocale)

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
