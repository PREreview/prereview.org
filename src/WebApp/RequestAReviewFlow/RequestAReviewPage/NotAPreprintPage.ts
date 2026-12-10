import { Array, flow } from 'effect'
import { RepositoryNames } from '../../../Domain/Datasets/index.ts'
import { ServerNames } from '../../../Domain/Preprints/index.ts'
import { html, plainText, rawHtml, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const NotAPreprintPage = (locale: SupportedLocale) =>
  PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText`Sorry, we only support preprints and datasets`,
    main: html`
      <h1><span ${languageAttributesFor('en')}>Sorry, we only support preprints and datasets</span></h1>

      <p ${languageAttributesFor('en')}>
        We support preprints from ${formatList(locale)(ServerNames)} and datasets from
        ${formatList(locale)(RepositoryNames)}.
      </p>

      <p ${languageAttributesFor('en')}>If this is a preprint or dataset, please ${mailToHelp(html`get in touch`)}.</p>

      <a href="${Routes.RequestAReview}" class="button">${translate(locale, 'forms', 'backLink')()}</a>
    `,
  })

const mailToHelp = (text: Html) => html`<a href="mailto:help@prereview.org">${text}</a>`

function formatList(
  ...args: ConstructorParameters<typeof Intl.ListFormat>
): (list: Array.NonEmptyReadonlyArray<Html | string>) => Html {
  const formatter = new Intl.ListFormat(...args)

  return flow(
    Array.map(item => html`<bdi>${item}</bdi>`.toString()),
    list => formatter.format(list),
    rawHtml,
  )
}
