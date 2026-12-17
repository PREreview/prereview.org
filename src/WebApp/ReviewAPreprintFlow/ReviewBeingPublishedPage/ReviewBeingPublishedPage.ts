import { html, plainText } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

export const ReviewBeingPublishedPage = ({
  preprintReviewId,
  locale,
}: {
  preprintReviewId: Uuid.Uuid
  locale: SupportedLocale
}) => {
  const t = translate(locale, 'forms')

  return StreamlinePageResponse({
    title: plainText`We’re publishing your PREreview`,
    main: html`
      <h1><span ${languageAttributesFor('en')}>We’re publishing your PREreview</span></h1>

      <poll-redirect>
        <div>
          <p><span ${languageAttributesFor('en')}>You’ll be able to see your PREreview shortly.</span></p>

          <a href="${Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId })}" class="button"
            >${t('reloadButton')()}</a
          >
        </div>

        <div hidden class="loading">
          <p><span ${languageAttributesFor('en')}>You’ll be able to see your PREreview shortly.</span></p>
        </div>

        <div hidden>
          <a href="${Routes.ReviewAPreprintReviewPublished.href({ preprintReviewId })}" class="button"
            >${t('continueButton')()}</a
          >
        </div>
      </poll-redirect>
    `,
    canonical: Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId }),
    js: ['poll-redirect.js'],
  })
}
