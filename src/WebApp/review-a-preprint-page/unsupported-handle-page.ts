import { Array, flow } from 'effect'
import { format } from 'fp-ts-routing'
import { ServerNames } from '../../Domain/Preprints/index.ts'
import { html, plainText, rawHtml, type Html } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { translate, type SupportedLocale } from '../../locales/index.ts'
import { reviewAPreprintMatch } from '../../routes.ts'
import * as StatusCodes from '../../StatusCodes.ts'
import { PageResponse } from '../Response/index.ts'

export const unsupportedHandlePage = (locale: SupportedLocale) =>
  PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText`Sorry, we don’t support this handle`,
    main: html`
      <h1 ${languageAttributesFor('en')}>Sorry, we don’t support this handle</h1>

      <p>
        ${translate(locale, 'review-a-preprint', 'supportPreprintsFrom')({ servers: formatList(locale)(ServerNames) })}
      </p>

      <p ${languageAttributesFor('en')}>
        If this handle is for a preprint on a server we don’t support, please ${mailToHelp(html`get in touch`)}.
      </p>

      <a href="${format(reviewAPreprintMatch.formatter, {})}" class="button"
        >${translate(locale, 'forms', 'backLink')()}</a
      >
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
