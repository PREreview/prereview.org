import { format } from 'fp-ts-routing'
import { nextFormPath, type Form } from '../../../Domain/PreprintReviews/index.ts'
import type { PreprintTitle } from '../../../Domain/Preprints/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { writeReviewStartMatch } from '../../../routes.ts'
import { PageResponse } from '../../Response/index.ts'

const cite = (lang: PreprintTitle['language']) => (text: Html) =>
  html`<cite ${languageAttributesFor(lang)}>${text}</cite>`

export const carryOnPage = (preprint: PreprintTitle, form: Form, locale: SupportedLocale) => {
  const t = translate(locale)
  return PageResponse({
    title: plainText`${t('write-review', 'writeAPrereview')()}`,
    nav: html`
      <a href="${Routes.PreprintReviews.href({ id: preprint.id })}" class="back"
        >${t('write-review', 'backToPreprint')()}</a
      >
    `,
    main: html`
      <h1>${t('write-review', 'writeAPrereview')()}</h1>

      <p>
        ${t(
          'write-review',
          'asYouHaveAlreadyStarted',
        )({ preprintTitle: preprint.title, cite: cite(preprint.language) })}
      </p>

      <a href="${nextFormPath({ form, preprintId: preprint.id })}" role="button" draggable="false"
        >${t('forms', 'continueButton')()}</a
      >
    `,
    canonical: format(writeReviewStartMatch.formatter, { id: preprint.id }),
  })
}
