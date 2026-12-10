import { Array, flow } from 'effect'
import { RepositoryNames } from '../../../Domain/Datasets/index.ts'
import { ServerNames } from '../../../Domain/Preprints/index.ts'
import { type Html, html, plainText, rawHtml } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const UnsupportedUrlPage = (locale: SupportedLocale) =>
  PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText(translate(locale, 'request-a-prereview-page', 'unsupportedUrlTitle')()),
    main: html`
      <h1>${translate(locale, 'request-a-prereview-page', 'unsupportedUrlTitle')()}</h1>

      <p ${languageAttributesFor('en')}>
        We support preprints from ${formatList(locale)(ServerNames)} and datasets from
        ${formatList(locale)(RepositoryNames)}.
      </p>

      <p ${languageAttributesFor('en')}>
        If this URL is for a preprint or dataset on a server or repository we don’t support, please
        <a href="mailto:help@prereview.org">get in touch</a>.
      </p>

      <p ${languageAttributesFor('en')}>
        Otherwise, if the preprint or dataset has a DOI, please try using that instead.
      </p>

      <a href="${Routes.RequestAReview}" class="button">${translate(locale, 'forms', 'backLink')()}</a>
    `,
  })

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
