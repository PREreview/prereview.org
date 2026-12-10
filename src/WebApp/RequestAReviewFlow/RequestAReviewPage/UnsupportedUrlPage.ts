import { Array, flow } from 'effect'
import { RepositoryNames } from '../../../Domain/Datasets/index.ts'
import { ServerNames } from '../../../Domain/Preprints/index.ts'
import { type Html, html, plainText, rawHtml } from '../../../html.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { PageResponse } from '../../Response/index.ts'

export const UnsupportedUrlPage = (locale: SupportedLocale) => {
  const t = translate(locale, 'request-a-prereview-page')

  return PageResponse({
    status: StatusCodes.BadRequest,
    title: plainText(t('unsupportedUrlTitle')()),
    main: html`
      <h1>${t('unsupportedUrlTitle')()}</h1>

      <p>
        ${t('supportPreprintsFrom')({
          servers: formatList(locale)(ServerNames),
          repositories: formatList(locale)(RepositoryNames),
        })}
      </p>

      <p>${t('urlContactUs')({ contact: text => html`<a href="mailto:help@prereview.org">${text}</a>` })}</p>

      <p>${t('tryDoi')()}</p>

      <a href="${Routes.RequestAReview}" class="button">${t('forms', 'backLink')()}</a>
    `,
  })
}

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
