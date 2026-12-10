import * as Datasets from '../../../Domain/Datasets/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const UnknownDatasetPage = (dataset: Datasets.DatasetId, locale: SupportedLocale) => {
  const t = translate(locale, 'request-a-prereview-page')

  return PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText`Sorry, we don’t know this dataset`,
    main: html`
      <h1><span ${languageAttributesFor('en')}>Sorry, we don’t know this dataset</span></h1>

      <p ${languageAttributesFor('en')}>
        We think the DOI <q class="select-all" dir="auto" translate="no">${dataset.value}</q> could be a
        ${Datasets.getRepositoryName(dataset)} dataset, but we can’t find any details.
      </p>

      <p>${t('checkCorrectDoi')()}</p>

      <p>${t('checkPastedDoi')()}</p>

      <p>${t('doiIsCorrect')({ contact: mailToHelp })}</p>

      <a href="${Routes.RequestAReview}" class="button">${t('forms', 'backLink')()}</a>
    `,
  })
}

const mailToHelp = (text: Html) => html`<a href="mailto:help@prereview.org">${text}</a>`
