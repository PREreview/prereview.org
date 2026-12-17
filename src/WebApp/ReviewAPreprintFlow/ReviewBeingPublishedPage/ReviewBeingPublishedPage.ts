import { Match } from 'effect'
import { html, plainText } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { PartialHtmlResponse, StreamlinePageResponse } from '../../Response/index.ts'

export type WaitTime = 'Short' | 'Long'

export const ReviewBeingPublishedPage = ({
  preprintReviewId,
  waitTime,
  locale,
}: {
  preprintReviewId: Uuid.Uuid
  waitTime: WaitTime
  locale: SupportedLocale
}) =>
  StreamlinePageResponse({
    title: plainText`We’re publishing your PREreview`,
    main: html`
      <h1><span ${languageAttributesFor('en')}>We’re publishing your PREreview</span></h1>

      <poll-partial interval="1000">
        <div data-poll-partial-class-when-polling="loading">
          ${waitingMessage({ preprintReviewId, waitTime, locale })}
        </div>
      </poll-partial>
    `,
    canonical: Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId }),
    js: ['poll-partial.js'],
  })

export const ReviewBeingPublishedPartial = ({
  preprintReviewId,
  waitTime,
  locale,
}: {
  preprintReviewId: Uuid.Uuid
  waitTime: WaitTime
  locale: SupportedLocale
}) =>
  PartialHtmlResponse({
    html: html`
      <poll-partial interval="1000">
        <div data-poll-partial-class-when-polling="loading">
          ${waitingMessage({ preprintReviewId, waitTime, locale })}
        </div>
      </poll-partial>
    `,
  })

export const ReviewPublishedPartial = ({
  preprintReviewId,
  locale,
}: {
  preprintReviewId: Uuid.Uuid
  locale: SupportedLocale
}) =>
  PartialHtmlResponse({
    html: html`
      <div>
        <a href="${Routes.ReviewAPreprintReviewPublished.href({ preprintReviewId })}" class="button"
          >${translate(locale, 'forms', 'continueButton')()}</a
        >
      </div>
    `,
  })

const waitingMessage = ({
  preprintReviewId,
  waitTime,
  locale,
}: {
  preprintReviewId: Uuid.Uuid
  waitTime: WaitTime
  locale: SupportedLocale
}) => html`
  ${Match.value(waitTime).pipe(
    Match.literalsExhaustive({
      Short: () =>
        html`<p><span ${languageAttributesFor('en')}>You’ll be able to see your PREreview shortly.</span></p>`,
      Long: () => html`
        <p>
          <span ${languageAttributesFor('en')}
            >Publishing your PREreview is taking longer than usual, but we’ll keep trying.</span
          >
        </p>

        <p>
          <span ${languageAttributesFor('en')}>You can leave this page and return later to check its status.</span>
        </p>

        <p>
          <span ${languageAttributesFor('en')}
            >If you have any questions, please <a href="mailto:help@prereview.org">get in touch</a>.</span
          >
        </p>
      `,
    }),
  )}

  <a
    href="${Routes.ReviewAPreprintReviewBeingPublished.href({ preprintReviewId })}"
    class="button"
    data-poll-partial-hide-when-polling="true"
    >${translate(locale, 'forms', 'reloadButton')()}</a
  >
`
