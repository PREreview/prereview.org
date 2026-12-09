import { DefaultLocale } from '../../../src/locales/index.ts'
import { Uuid } from '../../../src/types/index.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/PublishedPage/PublishedPage.ts'
import { expect, test } from '../../base.ts'

const reviewRequestId = Uuid.Uuid('1e4959fa-b753-4b00-aece-3851ad7b1488')

const locale = DefaultLocale

test('content looks right', async ({ showPage }) => {
  const response = _.PublishedPage(locale, reviewRequestId)

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
