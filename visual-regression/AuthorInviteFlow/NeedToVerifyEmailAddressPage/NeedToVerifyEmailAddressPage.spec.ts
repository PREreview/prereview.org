import { UnverifiedContactEmailAddress } from '../../../src/Domain/ContactEmailAddresses/index.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { EmailAddress } from '../../../src/types/EmailAddress.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import { renderNeedToVerifyEmailAddressPage } from '../../../src/WebApp/AuthorInviteFlow/NeedToVerifyEmailAddressPage/NeedToVerifyEmailAddressPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = renderNeedToVerifyEmailAddressPage({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    contactEmailAddress: new UnverifiedContactEmailAddress({
      value: EmailAddress('jcarberry@example.com'),
      contactAddressId: Uuid('2a29e36c-da26-438d-9a67-577101fa8968'),
    }),
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
