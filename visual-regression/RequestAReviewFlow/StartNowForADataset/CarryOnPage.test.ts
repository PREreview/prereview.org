import * as Datasets from '../../../src/Domain/Datasets/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import * as Routes from '../../../src/routes.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/StartNowForADataset/CarryOnPage.ts'
import { expect, test } from '../../base.ts'

const dataset = new Datasets.DryadDatasetId({ value: Doi('10.5061/dryad.wstqjq2n3') })

const locale = DefaultLocale

const reviewRequestId = Uuid('c0c1e85a-e919-43c6-b69f-022617f9cffd')

test('content looks right when it has already been started', async ({ showPage }) => {
  const response = _.CarryOnPage(locale, dataset, reviewRequestId, Routes.RequestAReviewCheckYourRequest)

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
