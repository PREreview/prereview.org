import { Match, Option, pipe, Result, String } from 'effect'
import { html, plainText, rawHtml } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { errorPrefix, errorSummary, saveAndContinueButton } from '../../../shared-translation-elements.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import type { Uuid } from '../../../types/index.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'
import type * as UseOfAiForm from './UseOfAiForm.ts'

export const UseOfAiPage = ({
  datasetReviewId,
  form,
  locale,
  otherAuthors,
}: {
  datasetReviewId: Uuid.Uuid
  form: UseOfAiForm.UseOfAiForm
  locale: SupportedLocale
  otherAuthors: boolean
}) => {
  const hasAnError = form._tag === 'InvalidForm'
  const t = translate(locale, 'review-a-dataset-flow')

  return StreamlinePageResponse({
    status: hasAnError ? StatusCodes.BadRequest : StatusCodes.OK,
    title: pipe(t('useOfAi')(), errorPrefix(locale, hasAnError), plainText),
    nav: html`
      <a
        href="${(otherAuthors
          ? Routes.ReviewADatasetCheckInvitationsToAppear
          : Routes.ReviewADatasetOthersNeedToBeListedOnTheReview
        ).href({ datasetReviewId })}"
        class="back"
        >${t('forms', 'backLink')()}</a
      >
    `,
    main: html`
      <form method="post" action="${Routes.ReviewADatasetUseOfAi.href({ datasetReviewId })}" novalidate>
        ${hasAnError ? pipe(form, toErrorItems(otherAuthors, locale), errorSummary(locale)) : ''}

        <h1>${t('useOfAi')()}</h1>

        <p>${t('discloseAiIdeas')()}</p>

        <p>${t('aiEditing')()}</p>

        <p>${t('understandHowCreated')()}</p>

        <div ${rawHtml(form._tag === 'InvalidForm' && Result.isFailure(form.generativeAiIdeas) ? 'class="error"' : '')}>
          <conditional-inputs>
            <fieldset
              role="group"
              ${rawHtml(
                form._tag === 'InvalidForm' && Result.isFailure(form.generativeAiIdeas)
                  ? 'aria-invalid="true" aria-errormessage="generative-ai-ideas-error"'
                  : '',
              )}
            >
              <legend>
                <h2>${otherAuthors ? t('didAuthorsUseAi')() : t('didYouUseAi')()}</h2>
              </legend>

              ${
                form._tag === 'InvalidForm' && Result.isFailure(form.generativeAiIdeas)
                  ? html`
                      <div class="error-message" id="generative-ai-ideas-error">
                        <span class="visually-hidden">${t('forms', 'errorPrefix')()}:</span>
                        ${Match.valueTags(form.generativeAiIdeas.failure, {
                          Missing: () => (otherAuthors ? t('selectYesIfAuthorsUsedAi')() : t('selectYesIfUsedAi')()),
                        })}
                      </div>
                    `
                  : ''
              }

              <ol>
                <li>
                  <label>
                    <input
                      name="generativeAiIdeas"
                      id="generative-ai-ideas-no"
                      type="radio"
                      value="no"
                      ${pipe(
                        Match.value(form),
                        Match.when({ _tag: 'CompletedForm', generativeAiIdeas: 'no' }, () => 'checked'),
                        Match.orElse(() => ''),
                      )}
                    />
                    ${t('no')()}
                  </label>
                </li>
                <li>
                  <label>
                    <input
                      name="generativeAiIdeas"
                      type="radio"
                      value="yes"
                      aria-controls="generative-ai-ideas-details-control"
                      ${pipe(
                        Match.value(form),
                        Match.when({ _tag: 'CompletedForm', generativeAiIdeas: 'yes' }, () => 'checked'),
                        Match.orElse(() => ''),
                      )}
                    />
                    ${t('yes')()}
                  </label>
                  <div class="conditional" id="generative-ai-ideas-details-control">
                    <div>
                      <label for="generative-ai-ideas-details" class="textarea"
                        >${otherAuthors ? t('howDidAuthorsUseAi')() : t('howDidYouUseAi')()}
                        ${t('forms', 'optionalSuffix')()}</label
                      >
                      <textarea
                        name="generativeAiIdeasDetails"
                        id="generative-ai-ideas-details"
                        placeholder=" "
                        dir="auto"
                        rows="5"
                      >
${Match.valueTags(form, {
  EmptyForm: () => '',
  InvalidForm: form => Option.getOrElse(form.generativeAiIdeasDetails, () => String.empty),
  CompletedForm: form => Option.getOrElse(form.generativeAiIdeasDetails, () => String.empty),
})}</textarea>
                    </div>
                  </div>
                </li>
              </ol>
            </fieldset>
          </conditional-inputs>
        </div>

        ${saveAndContinueButton(locale)}
      </form>
    `,
    canonical: Routes.ReviewADatasetUseOfAi.href({ datasetReviewId }),
    js: hasAnError ? ['conditional-inputs.js', 'error-summary.js'] : ['conditional-inputs.js'],
    skipToLabel: 'form',
  })
}

const toErrorItems = (otherAuthors: boolean, locale: SupportedLocale) => (form: UseOfAiForm.InvalidForm) => html`
  ${
    Result.isFailure(form.generativeAiIdeas)
      ? html`
          <li>
            <a href="#generative-ai-ideas-no">
              ${Match.valueTags(form.generativeAiIdeas.failure, {
                Missing: () =>
                  otherAuthors
                    ? translate(locale, 'review-a-dataset-flow', 'selectYesIfAuthorsUsedAi')()
                    : translate(locale, 'review-a-dataset-flow', 'selectYesIfUsedAi')(),
              })}
            </a>
          </li>
        `
      : ''
  }
`
