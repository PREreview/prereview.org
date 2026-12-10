import { Match, pipe, Result } from 'effect'
import { html, plainText, rawHtml } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { errorPrefix } from '../../../shared-translation-elements.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'
import type * as RequestAReviewForm from './RequestAReviewForm.ts'

export const RequestAPrereviewPage = (form: RequestAReviewForm.IncompleteForm, locale: SupportedLocale) => {
  const hasAnError = form._tag === 'InvalidForm'
  const t = translate(locale)

  return PageResponse({
    status: hasAnError ? StatusCodes.BadRequest : StatusCodes.OK,
    title: pipe(html`Which preprint or dataset would you like reviewed?`, errorPrefix(locale, hasAnError), plainText),
    nav: html`<a href="${Routes.HomePage}" class="back">${t('forms', 'backLink')()}</a>`,
    main: html`
      <form method="post" action="${Routes.RequestAReview}" novalidate>
        ${
          hasAnError
            ? html`
                <error-summary aria-labelledby="error-summary-title" role="alert">
                  <h2 id="error-summary-title">${t('forms', 'errorSummaryTitle')()}</h2>
                  <ul>
                    <li>
                      <a href="#which-preprint"
                        ><span ${languageAttributesFor('en')}>Enter the preprint or dataset DOI or URL</span></a
                      >
                    </li>
                  </ul>
                </error-summary>
              `
            : ''
        }

        <div ${rawHtml(hasAnError ? 'class="error"' : '')}>
          <h1>
            <label id="which-preprint-label" for="which-preprint"
              ><span ${languageAttributesFor('en')}>Which preprint or dataset would you like reviewed?</span></label
            >
          </h1>

          <p id="which-preprint-tip" role="note" ${languageAttributesFor('en')}>
            Use the preprint or dataset DOI or URL.
          </p>

          <details>
            <summary>${t('request-a-prereview-page', 'whatIsDoi')()}</summary>

            <div>
              <p ${languageAttributesFor('en')}>
                A <a href="https://www.doi.org/"><dfn>DOI</dfn></a> is a unique identifier that you can find on many
                preprints and datasets. For example,
                <q class="select-all" dir="auto" translate="no">10.1101/2022.10.06.511170</q> or
                <q class="select-all" dir="auto" translate="no">https://doi.org/10.1101/2022.10.06.511170</q>.
              </p>
            </div>
          </details>

          ${
            hasAnError && Result.isFailure(form.whichPreprint)
              ? html`
                  <div class="error-message" id="which-preprint-error">
                    <span class="visually-hidden">${t('forms', 'errorPrefix')()}:</span>
                    <span ${languageAttributesFor('en')}>Enter the preprint or dataset DOI or URL</span>
                  </div>
                `
              : ''
          }

          <input
            id="which-preprint"
            name="whichPreprint"
            type="text"
            size="60"
            dir="ltr"
            spellcheck="false"
            aria-describedby="which-preprint-tip"
            ${
              hasAnError && Result.isFailure(form.whichPreprint)
                ? html`aria-invalid="true" aria-errormessage="which-preprint-error"
                  ${Match.valueTags(form.whichPreprint.failure, {
                    Invalid: ({ value }) => html`value="${value}"`,
                    Missing: () => '',
                  })}`
                : ''
            }
          />
        </div>

        <button>${t('forms', 'continueButton')()}</button>
      </form>
    `,
    skipToLabel: 'form',
    canonical: Routes.RequestAReview,
    js: hasAnError ? ['error-summary.js'] : [],
  })
}
