import { Result } from 'effect'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as ReceiveNotificationsForm from '../../../src/WebApp/RequestAReviewFlow/ReceiveNotificationsPage/ReceiveNotificationsForm.ts'
import * as _ from '../../../src/WebApp/RequestAReviewFlow/ReceiveNotificationsPage/ReceiveNotificationsPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.renderReceiveNotificationsPage({
    form: new ReceiveNotificationsForm.EmptyForm(),
    locale,
    reviewRequestId,
    subjectType: 'preprint',
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right for a dataset', async ({ showPage }) => {
  const response = _.renderReceiveNotificationsPage({
    form: new ReceiveNotificationsForm.EmptyForm(),
    locale,
    reviewRequestId,
    subjectType: 'dataset',
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when fields are missing', async ({ showPage }) => {
  const response = _.renderReceiveNotificationsPage({
    form: new ReceiveNotificationsForm.InvalidForm({
      receiveNotifications: Result.fail(new ReceiveNotificationsForm.Missing()),
    }),
    locale,
    reviewRequestId,
    subjectType: 'preprint',
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const reviewRequestId = Uuid('1e4959fa-b753-4b00-aece-3851ad7b1488')

const locale = DefaultLocale
