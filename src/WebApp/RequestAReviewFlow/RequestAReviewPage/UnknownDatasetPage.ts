import { Match } from 'effect'
import type * as Datasets from '../../../Domain/Datasets/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const UnknownDatasetPage = (dataset: Datasets.DatasetId, locale: SupportedLocale) => {
  const t = translate(locale, 'request-a-prereview-page')

  return PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText(t('doNotKnowDataset')()),
    main: html`
      <h1>${t('doNotKnowDataset')()}</h1>

      <p>
        ${Match.valueTags(dataset, {
          DryadDatasetId: () => t('doiCouldBeDryadDataset'),
          ScieloDatasetId: () => t('doiCouldBeScieloDataset'),
          ZenodoDatasetId: () => t('doiCouldBeZenodoDataset'),
        })({ doi: html`<q class="select-all" dir="auto" translate="no">${dataset.value}</q>` })}
      </p>

      <p>${t('checkCorrectDoi')()}</p>

      <p>${t('checkPastedDoi')()}</p>

      <p>${t('doiIsCorrect')({ contact: mailToHelp })}</p>

      <a href="${Routes.RequestAReview}" class="button">${t('forms', 'backLink')()}</a>
    `,
  })
}

const mailToHelp = (text: Html) => html`<a href="mailto:help@prereview.org">${text}</a>`
