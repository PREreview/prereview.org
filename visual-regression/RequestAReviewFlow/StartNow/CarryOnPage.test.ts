import { BiorxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import * as Routes from '../../../src/routes.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/StartNow/CarryOnPage.ts'
import { expect, test } from '../../base.ts'

const preprint = new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') })

const locale = DefaultLocale

const reviewRequestId = Uuid('c0c1e85a-e919-43c6-b69f-022617f9cffd')

test('content looks right when it has already been started', async ({ showPage }) => {
  const response = _.CarryOnPage(locale, preprint, reviewRequestId, Routes.RequestAReviewCheckYourRequest)

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
