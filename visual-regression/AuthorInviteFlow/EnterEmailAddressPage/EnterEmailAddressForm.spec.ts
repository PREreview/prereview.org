import { Result } from 'effect'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { EmailAddress } from '../../../src/types/EmailAddress.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import {
  Invalid,
  Missing,
  renderEnterEmailAddressForm,
} from '../../../src/WebApp/AuthorInviteFlow/EnterEmailAddressPage/EnterEmailAddressForm.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = renderEnterEmailAddressForm({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    invitedEmailAddresses,
    form: { useInvitedAddress: Result.succeed(undefined), otherEmailAddress: Result.succeed(undefined) },
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when fields are missing', async ({ showPage }) => {
  await test.step('choice field', async () => {
    const response = renderEnterEmailAddressForm({
      reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
      invitedEmailAddresses,
      form: { useInvitedAddress: Result.fail(new Missing()), otherEmailAddress: Result.succeed(undefined) },
      locale: DefaultLocale,
    })

    const content = await showPage(response)

    await expect(content).toHaveScreenshot()
  })

  await test.step('other email address field', async () => {
    const response = renderEnterEmailAddressForm({
      reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
      invitedEmailAddresses,
      form: { useInvitedAddress: Result.succeed('no'), otherEmailAddress: Result.fail(new Missing()) },
      locale: DefaultLocale,
    })

    const content = await showPage(response)

    await expect(content).toHaveScreenshot()
  })
})

test('content looks right when fields are invalid', async ({ showPage }) => {
  const response = renderEnterEmailAddressForm({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    invitedEmailAddresses,
    form: {
      useInvitedAddress: Result.succeed('no'),
      otherEmailAddress: Result.fail(new Invalid({ value: 'not an email address' })),
    },
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with more than one invited address', async ({ showPage }) => {
  const response = renderEnterEmailAddressForm({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    invitedEmailAddresses: [
      ...invitedEmailAddresses,
      { invitationId: Uuid('c2b1f1f4-6f0a-4c38-9a3a-6b5a0f6c1d2e'), emailAddress: EmailAddress('josiah@example.com') },
    ],
    form: { useInvitedAddress: Result.succeed(undefined), otherEmailAddress: Result.succeed(undefined) },
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right without an invited address', async ({ showPage }) => {
  const response = renderEnterEmailAddressForm({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    invitedEmailAddresses: [],
    form: { useInvitedAddress: Result.succeed(undefined), otherEmailAddress: Result.succeed(undefined) },
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right without an invited address when the email address is missing', async ({ showPage }) => {
  const response = renderEnterEmailAddressForm({
    reviewId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    invitedEmailAddresses: [],
    form: { useInvitedAddress: Result.succeed('no'), otherEmailAddress: Result.fail(new Missing()) },
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const invitedEmailAddresses = [
  { invitationId: Uuid('5bd1c6b4-2b1e-4a8f-9a55-8f6d0b8c2c11'), emailAddress: EmailAddress('jcarberry@example.com') },
]
