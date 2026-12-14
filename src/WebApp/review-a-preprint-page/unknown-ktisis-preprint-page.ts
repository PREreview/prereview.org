import { format } from 'fp-ts-routing'
import type { KtisisPreprintId } from '../../Domain/Preprints/index.ts'
import { html, plainText, type Html } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { translate, type SupportedLocale } from '../../locales/index.ts'
import { reviewAPreprintMatch } from '../../routes.ts'
import * as StatusCodes from '../../StatusCodes.ts'
import { PageResponse } from '../Response/index.ts'

export const createUnknownKtisisPreprintPage = (preprint: KtisisPreprintId, locale: SupportedLocale) =>
  PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText(translate(locale, 'review-a-preprint', 'doNotKnowPreprint')()),
    main: html`
      <h1>${translate(locale, 'review-a-preprint', 'doNotKnowPreprint')()}</h1>

      <p ${languageAttributesFor('en')}>
        We think the handle <q class="select-all" dir="auto" translate="no">${preprint.value}</q> could be a Ktisis
        preprint, but we can’t find any details.
      </p>

      <p ${languageAttributesFor('en')}>If you typed the handle, check it is correct.</p>

      <p ${languageAttributesFor('en')}>If you pasted the handle, check you copied the entire address.</p>

      <p ${languageAttributesFor('en')}>If the handle is correct, please ${mailToHelp(html`get in touch`)}.</p>

      <a href="${format(reviewAPreprintMatch.formatter, {})}" class="button"
        >${translate(locale, 'forms', 'backLink')()}</a
      >
    `,
  })

const mailToHelp = (text: Html) => html`<a href="mailto:help@prereview.org">${text}</a>`
