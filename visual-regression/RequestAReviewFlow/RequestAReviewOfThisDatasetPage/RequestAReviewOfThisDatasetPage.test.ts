import * as Datasets from '../../../src/Domain/Datasets/index.ts'
import { rawHtml } from '../../../src/html.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/RequestAReviewOfThisDatasetPage/RequestAReviewOfThisDatasetPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.RequestAReviewOfThisDatasetPage({ dataset, isLoggedIn: false, locale })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when a user is logged in', async ({ showPage }) => {
  const response = _.RequestAReviewOfThisDatasetPage({ dataset, isLoggedIn: true, locale })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const dataset = new Datasets.DatasetTitle({
  id: new Datasets.DryadDatasetId({ value: Doi('10.5061/dryad.wstqjq2n3') }),
  language: 'en',
  title: rawHtml('Metadata collected from 500 articles in the field of ecology and evolution'),
})

const locale = DefaultLocale
