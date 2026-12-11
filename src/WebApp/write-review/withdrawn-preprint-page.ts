import { format, type Formatter } from 'fp-ts-routing'
import type { IndeterminatePreprintId, PreprintId } from '../../Domain/Preprints/index.ts'
import { html, plainText } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { translate, type SupportedLocale } from '../../locales/index.ts'
import * as Routes from '../../routes.ts'
import * as StatusCodes from '../../StatusCodes.ts'
import { PageResponse } from '../Response/index.ts'

export const withdrawnPreprintPage = (
  preprint: PreprintId,
  canonical: Formatter<{ id: IndeterminatePreprintId }>,
  locale: SupportedLocale,
) =>
  PageResponse({
    status: StatusCodes.Gone,
    title: plainText('This preprint has been withdrawn'),
    nav: html`
      <a href="${Routes.PreprintReviews.href({ id: preprint })}" class="back"
        >${translate(locale, 'write-review', 'backToPreprint')()}</a
      >
    `,
    main: html`
      <h1 ${languageAttributesFor('en')}>This preprint has been withdrawn</h1>

      <p ${languageAttributesFor('en')}>You can’t write a PREreview of a preprint that’s been withdrawn.</p>
    `,
    canonical: format(canonical, { id: preprint }),
  })
