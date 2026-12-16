import { pipe } from 'effect'
import { html, plainText } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { PageResponse } from '../../Response/index.ts'

export const renderCarryOnPage = ({
  invitationId,
  nextStep,
  locale,
}: {
  invitationId: Uuid
  nextStep: string
  locale: SupportedLocale
}) => {
  const t = translate(locale, 'author-invite-flow')

  return PageResponse({
    title: pipe(t('beListed')(), plainText),
    main: html`
      <h1>${t('beListed')()}</h1>

      <p>${t('asYouHaveAlreadyStartedWeWillTakeYouToTheNextStep')()}</p>

      <a href="${nextStep}" role="button" draggable="false">${translate(locale, 'forms', 'continueButton')()}</a>
    `,
    canonical: Routes.AuthorInviteAcceptInvite.href({ invitationId }),
  })
}
