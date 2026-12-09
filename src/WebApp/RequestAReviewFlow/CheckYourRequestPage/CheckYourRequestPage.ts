import { pipe } from 'effect'
import { format } from 'fp-ts-routing'
import type { PreprintId } from '../../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { html, plainText, type Html } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { profileMatch } from '../../../routes.ts'
import { ProfileId, type Uuid } from '../../../types/index.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

const visuallyHidden = (s: Html) => html`<span class="visually-hidden">${s}</span>`

export function CheckYourRequestPage({
  preprint,
  reviewRequest,
  locale,
}: {
  preprint: PreprintId
  reviewRequest: { persona: Prereviewers.Persona; reviewRequestId: Uuid.Uuid }
  locale: SupportedLocale
}) {
  const t = translate(locale, 'request-review-flow')
  return StreamlinePageResponse({
    title: pipe(t('checkYourRequest')(), plainText),
    nav: html`<a
      href="${Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId: reviewRequest.reviewRequestId })}"
      class="back"
      >${translate(locale, 'forms', 'backLink')()}</a
    >`,
    main: html`
      <single-use-form>
        <form method="post" action="${Routes.RequestAReviewCheckYourRequest.href({ preprintId: preprint })}" novalidate>
          <h1>${t('checkYourRequest')()}</h1>

          <div class="summary-card">
            <div>
              <h2>${t('yourDetails')()}</h2>
            </div>

            <dl class="summary-list">
              <div>
                <dt>${t('publishedName')()}</dt>
                <dd>${displayAuthor(reviewRequest.persona)}</dd>
                <dd>
                  <a
                    href="${Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId: reviewRequest.reviewRequestId })}"
                    >${t('changeName')({ visuallyHidden })}</a
                  >
                </dd>
              </div>
            </dl>
          </div>

          <h2>${t('nowPublishYourRequest')()}</h2>

          <p>${t('weWillShareYourRequest')()}</p>

          <button>${t('requestPrereview')()}</button>
        </form>
      </single-use-form>
    `,
    canonical: Routes.RequestAReviewCheckYourRequest.href({ preprintId: preprint }),
    skipToLabel: 'form',
    js: ['single-use-form.js'],
  })
}

const displayAuthor = Prereviewers.matchPersona({
  onPublic: persona =>
    html`<a
      href="${format(profileMatch.formatter, { profile: ProfileId.forPersona(persona) })}"
      class="orcid"
      dir="auto"
      >${persona.displayName}</a
    >`,
  onPseudonym: persona =>
    html`<a href="${format(profileMatch.formatter, { profile: ProfileId.forPersona(persona) })}" dir="auto"
      >${persona.pseudonym}</a
    >`,
})
