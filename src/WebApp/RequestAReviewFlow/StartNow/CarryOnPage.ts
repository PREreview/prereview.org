import { pipe } from 'effect'
import { format } from 'fp-ts-routing'
import type { IndeterminatePreprintId, PreprintId } from '../../../Domain/Preprints/index.ts'
import { html, plainText } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { preprintReviewsMatch } from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { PageResponse } from '../../Response/index.ts'

export const CarryOnPage = (
  locale: SupportedLocale,
  preprint: PreprintId,
  reviewRequestId: Uuid,
  nextRoute: Pick<Routes.Route<{ preprintId: IndeterminatePreprintId; reviewRequestId: Uuid }>, 'href'>,
) => {
  const t = translate(locale, 'request-review-flow')

  return PageResponse({
    title: pipe(t('requestAPrereview')(), plainText),
    nav: html`
      <a href="${format(preprintReviewsMatch.formatter, { id: preprint })}" class="back">${t('backToPreprint')()}</a>
    `,
    main: html`
      <h1>${t('requestAPrereview')()}</h1>

      <p>${t('asYouHaveAlreadyStarted')()}</p>

      <a href="${nextRoute.href({ preprintId: preprint, reviewRequestId })}" role="button" draggable="false"
        >${translate(locale, 'forms', 'continueButton')()}</a
      >
    `,
    canonical: Routes.RequestAReviewStartNow.href({ preprintId: preprint }),
  })
}
