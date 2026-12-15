import { html, plainText } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import type { Uuid } from '../../../types/index.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

export const renderInviteDeclinedPage = ({
  invitationId,
  locale,
}: {
  invitationId: Uuid.Uuid
  locale: SupportedLocale
}) => {
  const t = translate(locale, 'author-invite-flow')

  return StreamlinePageResponse({
    status: StatusCodes.OK,
    title: plainText(t('invitationDeclined')()),
    main: html`
      <h1>${t('invitationDeclined')()}</h1>

      <p>${t('youHaveDeclinedToAppearAsAuthor')()}</p>

      <p>${t('youCanCloseThisWindow')()}</p>
    `,
    canonical: Routes.AuthorInviteDecline.href({ invitationId }),
    allowRobots: false,
  })
}
