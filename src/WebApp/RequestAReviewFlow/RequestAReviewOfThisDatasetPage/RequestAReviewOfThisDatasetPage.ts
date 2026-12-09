import { Boolean, pipe } from 'effect'
import type * as Datasets from '../../../Domain/Datasets/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { PageResponse } from '../../Response/index.ts'

const orcidLinkAsDefinition = (text: Html) => html`<a href="https://orcid.org/"><dfn>${text}</dfn></a>`

export const RequestAReviewOfThisDatasetPage = ({
  dataset,
  isLoggedIn,
  locale,
}: {
  dataset: Datasets.DatasetTitle
  locale: SupportedLocale
  isLoggedIn: boolean
}) => {
  const t = translate(locale, 'request-review-flow')
  const datasetTitle = html`<cite ${languageAttributesFor(dataset.language)}>${dataset.title}</cite>`

  return PageResponse({
    title: pipe(t('requestAPrereview')(), plainText),
    nav: html`
      <a href="${Routes.DatasetReviews.href({ datasetId: dataset.id })}" class="back"
        ><span ${languageAttributesFor('en')}>Back to dataset</span></a
      >
    `,
    main: html`
      <h1>${t('requestAPrereview')()}</h1>

      <p ${languageAttributesFor('en')}>
        You can request a PREreview of ${datasetTitle}. A PREreview is a review of a dataset and can vary from a few
        sentences to a lengthy report.
      </p>

      ${Boolean.match(isLoggedIn, {
        onTrue: () => '',
        onFalse: () => html`
          <h2>${t('beforeYouStart')()}</h2>

          <p>${t('weWillAskYouToLogInWithYourOrcid')()}</p>

          <details>
            <summary>${t('whatIsAnOrcid')()}</summary>

            <div>
              <p>${t('orcidExplainer')({ orcidLinkAsDefinition })}</p>
            </div>
          </details>
        `,
      })}

      <a
        href="${Routes.RequestAReviewStartNowForADataset.href({ datasetId: dataset.id })}"
        role="button"
        draggable="false"
        >${t('forms', 'startButton')()}</a
      >
    `,
    canonical: Routes.RequestAReviewOfThisDataset.href({ datasetId: dataset.id }),
    allowRobots: false,
  })
}
