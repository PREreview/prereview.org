import { DefaultLocale } from '../../../src/locales/index.ts'
import { EmailAddress } from '../../../src/types/EmailAddress.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/NeedToVerifyEmailAddressPage/NeedToVerifyEmailAddressPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.renderNeedToVerifyEmailAddressPage({
    reviewRequestId,
    emailAddress,
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const reviewRequestId = Uuid('1e4959fa-b753-4b00-aece-3851ad7b1488')

const emailAddress = EmailAddress('jcarberry@example.com')

const locale = DefaultLocale
