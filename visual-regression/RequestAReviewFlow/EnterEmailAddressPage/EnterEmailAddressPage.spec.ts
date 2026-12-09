import { Result } from 'effect'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { EmailAddress, Uuid } from '../../../src/types/index.ts'
import * as EnterEmailAddressForm from '../../../src/WebApp/RequestAReviewFlow/EnterEmailAddressPage/EnterEmailAddressForm.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/EnterEmailAddressPage/EnterEmailAddressPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.renderEnterEmailAddressPage({
    reviewRequestId,
    form: new EnterEmailAddressForm.EmptyForm(),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when there is an email address', async ({ showPage }) => {
  const response = _.renderEnterEmailAddressPage({
    reviewRequestId,
    form: new EnterEmailAddressForm.CompletedForm({ emailAddress: EmailAddress.EmailAddress('jcarberry@example.com') }),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when the email address is missing', async ({ showPage }) => {
  const response = _.renderEnterEmailAddressPage({
    reviewRequestId,
    form: new EnterEmailAddressForm.InvalidForm({ emailAddress: Result.fail(new EnterEmailAddressForm.Missing()) }),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when the email address is invalid', async ({ showPage }) => {
  const response = _.renderEnterEmailAddressPage({
    reviewRequestId,
    form: new EnterEmailAddressForm.InvalidForm({
      emailAddress: Result.fail(new EnterEmailAddressForm.Invalid({ value: 'not an email address' })),
    }),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const reviewRequestId = Uuid.Uuid('1e4959fa-b753-4b00-aece-3851ad7b1488')

const locale = DefaultLocale
