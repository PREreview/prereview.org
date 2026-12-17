import * as _ from '../../../src/WebApp/ReviewAPreprintFlow/ReviewBeingPublishedPage/ReviewBeingPublishedPage.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Uuid } from '../../../src/types/index.ts'

import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.ReviewBeingPublishedPage({ preprintReviewId, waitTime: 'Short', locale: DefaultLocale })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when it is taking longer than usual', async ({ showPage }) => {
  const response = _.ReviewBeingPublishedPage({ preprintReviewId, waitTime: 'Long', locale: DefaultLocale })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const preprintReviewId = Uuid.Uuid('6c7c36e6-e843-4c95-9c56-18279e9ca84f')
