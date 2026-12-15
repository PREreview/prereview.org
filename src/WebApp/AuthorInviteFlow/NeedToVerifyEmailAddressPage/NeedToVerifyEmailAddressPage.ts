import { pipe } from 'effect'
import type { UnverifiedContactEmailAddress } from '../../../Domain/ContactEmailAddresses/index.ts'
import { html, plainText } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

export function renderNeedToVerifyEmailAddressPage({
  contactEmailAddress,
  reviewId,
  locale,
}: {
  contactEmailAddress: UnverifiedContactEmailAddress
  reviewId: Uuid | number
  locale: SupportedLocale
}) {
  const t = translate(locale, 'author-invite-flow')
  return StreamlinePageResponse({
    title: pipe(t('verifyYourEmailAddress')(), plainText),
    main: html`
      <h1>${t('verifyYourEmailAddress')()}</h1>

      <p>
        ${t('pleaseOpenLinkInEmailWeSentYou')({
          contactEmailAddress: html`<bdi>${contactEmailAddress.value}</bdi>`,
        })}
      </p>

      <p>${t('onceVerifiedYouCanClosePage')()}</p>
    `,
    canonical: Routes.AuthorInviteNeedToVerifyEmailAddress.href({ reviewId }),
  })
}
