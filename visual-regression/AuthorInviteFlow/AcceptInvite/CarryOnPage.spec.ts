import { DefaultLocale } from '../../../src/locales/index.ts'
import * as Routes from '../../../src/routes.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import { renderCarryOnPage } from '../../../src/WebApp/AuthorInviteFlow/AcceptInvite/CarryOnPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = renderCarryOnPage({
    invitationId: Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0'),
    nextStep: Routes.AuthorInviteChooseYourPersona.href({ reviewId: 1234 }),
    locale: DefaultLocale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})
