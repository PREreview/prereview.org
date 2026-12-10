import { Match, pipe, Result, Schema } from 'effect'
import { format } from 'fp-ts-routing'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { html, plainText, rawHtml, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { preprintReviewsMatch } from '../../../routes.ts'
import { errorPrefix, errorSummary, saveAndContinueButton } from '../../../shared-translation-elements.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'
import type { ChooseYourPersonaForm, InvalidForm } from './ChooseYourPersonaForm.ts'

const definition = (text: Html) => html`<dfn>${text}</dfn>`

const isDatasetId = Schema.is(Datasets.DatasetId)

const isPreprintId = Schema.is(Preprints.IndeterminatePreprintId)

export function ChooseYourPersonaPage({
  form,
  reviewRequestId,
  subject,
  publicPersona,
  pseudonymPersona,
  locale,
}: {
  form: ChooseYourPersonaForm
  reviewRequestId: Uuid
  subject: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  publicPersona: Prereviewers.PublicPersona
  pseudonymPersona: Prereviewers.PseudonymPersona
  locale: SupportedLocale
}) {
  const hasAnError = form._tag === 'InvalidForm'
  const t = translate(locale, 'request-review-flow')

  return StreamlinePageResponse({
    status: hasAnError ? StatusCodes.BadRequest : StatusCodes.OK,
    title: pipe(t('whatNameWouldYouLikeToUse')(), errorPrefix(locale, hasAnError), plainText),
    nav: Match.value(subject).pipe(
      Match.when(
        isDatasetId,
        datasetId =>
          html`<a href="${Routes.DatasetReviews.href({ datasetId })}" class="back"
            ><span ${languageAttributesFor('en')}>Back to dataset</span></a
          >`,
      ),
      Match.when(
        isPreprintId,
        preprintId =>
          html`<a href="${format(preprintReviewsMatch.formatter, { id: preprintId })}" class="back"
            >${t('backToPreprint')()}</a
          >`,
      ),
      Match.exhaustive,
    ),
    main: html`
      <form method="post" action="${Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId })}" novalidate>
        ${hasAnError ? pipe(form, toErrorItems(locale), errorSummary(locale)) : ''}

        <div ${rawHtml(hasAnError ? 'class="error"' : '')}>
          <fieldset
            role="group"
            aria-describedby="choose-your-persona-tip"
            ${rawHtml(hasAnError ? 'aria-invalid="true" aria-errormessage="choose-your-persona-error"' : '')}
          >
            <legend>
              <h1>${t('whatNameWouldYouLikeToUse')()}</h1>
            </legend>

            <p id="choose-your-persona-tip" role="note">${t('chooseBetweenOrcidNameAndPseudonym')()}</p>

            <details>
              <summary>${t('whatIsAPrereviewPseudonym')()}</summary>

              <div>
                <p>
                  ${t('prereviewPseudonymExplainer')({
                    definition,
                    pseudonym: rawHtml(pseudonymPersona.pseudonym.replace(' ', '&nbsp;')),
                  })}
                </p>

                ${Match.value(subject).pipe(
                  Match.when(
                    isDatasetId,
                    () =>
                      html`<p ${languageAttributesFor('en')}>
                        Using your pseudonym, you can contribute to open dataset review without fearing retribution or
                        judgment that may occur when using your real name. However, using a pseudonym retains an element
                        of accountability.
                      </p>`,
                  ),
                  Match.when(isPreprintId, () => html`<p>${t('whyUseAPseudonym')()}</p>`),
                  Match.exhaustive,
                )}
              </div>
            </details>

            ${
              hasAnError && Result.isFailure(form.chooseYourPersona)
                ? html`
                    <div class="error-message" id="choose-your-persona-error">
                      <span class="visually-hidden">${translate(locale, 'forms', 'errorPrefix')()}:</span>
                      ${Match.valueTags(form.chooseYourPersona.failure, {
                        Missing: t('selectNameYouWouldLikeToUse'),
                      })}
                    </div>
                  `
                : ''
            }

            <ol>
              <li>
                <label>
                  <input
                    name="chooseYourPersona"
                    id="choose-your-persona-public"
                    type="radio"
                    value="public"
                    aria-describedby="choose-your-persona-tip-public"
                    ${pipe(
                      Match.value(form),
                      Match.when(
                        { _tag: 'CompletedForm', chooseYourPersona: persona => persona === 'public' },
                        () => 'checked',
                      ),
                      Match.orElse(() => ''),
                    )}
                  />
                  <bdi translate="no">${publicPersona.displayName}</bdi>
                </label>
                <p id="choose-your-persona-tip-public" role="note">${t('weWillLinkRequestToYourOrcid')()}</p>
              </li>
              <li>
                <label>
                  <input
                    name="chooseYourPersona"
                    type="radio"
                    value="pseudonym"
                    aria-describedby="choose-your-persona-tip-pseudonym"
                    ${pipe(
                      Match.value(form),
                      Match.when(
                        { _tag: 'CompletedForm', chooseYourPersona: persona => persona === 'pseudonym' },
                        () => 'checked',
                      ),
                      Match.orElse(() => ''),
                    )}
                  />
                  <bdi translate="no">${pseudonymPersona.pseudonym}</bdi>
                </label>
                <p id="choose-your-persona-tip-pseudonym" role="note">
                  ${t('weWillLinkRequestToOthersThatUseYourPseudonym')()}
                </p>
              </li>
            </ol>
          </fieldset>
        </div>

        ${saveAndContinueButton(locale)}
      </form>
    `,
    canonical: Routes.RequestAReviewChooseYourPersona.href({ reviewRequestId }),
    skipToLabel: 'form',
    js: hasAnError ? ['error-summary.js'] : [],
  })
}

const toErrorItems = (locale: SupportedLocale) => (form: InvalidForm) => html`
  ${
    Result.isFailure(form.chooseYourPersona)
      ? html`
          <li>
            <a href="#choose-your-persona-public">
              ${Match.valueTags(form.chooseYourPersona.failure, {
                Missing: translate(locale, 'request-review-flow', 'selectNameYouWouldLikeToUse'),
              })}
            </a>
          </li>
        `
      : ''
  }
`
