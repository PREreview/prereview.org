import { pipe } from 'effect'
import type * as Datasets from '../../../Domain/Datasets/index.ts'
import { html, plainText } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { PageResponse } from '../../Response/index.ts'

export const CarryOnPage = (
  locale: SupportedLocale,
  dataset: Datasets.DatasetId,
  reviewRequestId: Uuid.Uuid,
  nextRoute: Routes.Route<{ reviewRequestId: Uuid.Uuid }>,
) => {
  const t = translate(locale, 'request-review-flow')

  return PageResponse({
    title: pipe(t('requestAPrereview')(), plainText),
    nav: html`
      <a href="${Routes.DatasetReviews.href({ datasetId: dataset })}" class="back"
        ><span ${languageAttributesFor('en')}>Back to dataset</span></a
      >
    `,
    main: html`
      <h1>${t('requestAPrereview')()}</h1>

      <p>${t('asYouHaveAlreadyStarted')()}</p>

      <a href="${nextRoute.href({ reviewRequestId })}" role="button" draggable="false"
        >${translate(locale, 'forms', 'continueButton')()}</a
      >
    `,
    canonical: Routes.RequestAReviewStartNowForADataset.href({ datasetId: dataset }),
  })
}
