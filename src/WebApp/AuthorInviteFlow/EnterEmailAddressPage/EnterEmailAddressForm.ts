import { Array, Match, pipe } from 'effect'
import * as E from 'fp-ts/lib/Either.js'
import { P, match } from 'ts-pattern'
import { hasAnError, type InvalidE, type MissingE } from '../../../form.ts'
import { html, plainText, rawHtml } from '../../../html.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { errorPrefix, errorSummary, saveAndContinueButton } from '../../../shared-translation-elements.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import type { EmailAddress } from '../../../types/EmailAddress.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

export interface EnterEmailAddressForm {
  readonly useInvitedAddress: E.Either<MissingE, Uuid | 'no' | undefined>
  readonly otherEmailAddress: E.Either<MissingE | InvalidE, EmailAddress | undefined>
}

export function renderEnterEmailAddressForm({
  form,
  reviewId,
  invitedEmailAddresses,
  locale,
}: {
  form: EnterEmailAddressForm
  reviewId: Uuid | number
  invitedEmailAddresses: ReadonlyArray<{ readonly invitationId: Uuid; readonly emailAddress: EmailAddress }>
  locale: SupportedLocale
}) {
  const error = hasAnError(form)
  const t = translate(locale, 'author-invite-flow')

  return StreamlinePageResponse({
    status: error ? StatusCodes.BadRequest : StatusCodes.OK,
    title: pipe(t('contactDetails')(), errorPrefix(locale, error), plainText),
    main: html`
      <form method="post" action="${Routes.AuthorInviteEnterEmailAddress.href({ reviewId })}" novalidate>
        ${error ? pipe(form, toErrorItems(locale), errorSummary(locale)) : ''}

        <h1>${t('contactDetails')()}</h1>

        <p>${t('readyToAddYourNameConfirmYourEmailFirst')()}</p>

        <p>${t('usedToContactYouAboutYourAccountAndPrereviews')()}</p>

        ${
          Array.isReadonlyArrayNonEmpty(invitedEmailAddresses)
            ? html`
                <div ${rawHtml(E.isLeft(form.useInvitedAddress) ? 'class="error"' : '')}>
                  <conditional-inputs>
                    <fieldset
                      role="group"
                      aria-describedby="use-invited-address-tip"
                      ${rawHtml(
                        E.isLeft(form.useInvitedAddress)
                          ? 'aria-invalid="true" aria-errormessage="use-invited-address-error"'
                          : '',
                      )}
                    >
                      <legend>
                        <h2>${t('whatEmailAddressShouldWeUse')()}</h2>
                      </legend>

                      ${
                        E.isLeft(form.useInvitedAddress)
                          ? html`
                              <div class="error-message" id="use-invited-address-error">
                                <span class="visually-hidden">${translate(locale, 'forms', 'errorPrefix')()}:</span>
                                ${Match.valueTags(form.useInvitedAddress.left, {
                          MissingE: t('selectTheEmailAddressYouWouldLikeToUse'),
                        })}
                              </div>
                            `
                          : ''
                      }

                      <ol>
                        ${Array.map(
                          invitedEmailAddresses,
                          ({ invitationId, emailAddress }, index) => html`
                            <li>
                              <label>
                                <input
                                  name="useInvitedAddress"
                                  ${index === 0 ? html`id="use-invited-address-yes"` : ''}
                                  type="radio"
                                  value="${invitationId}"
                                  ${match(form.useInvitedAddress)
                            .with({ right: invitationId }, () => 'checked')
                            .otherwise(() => '')}
                                />
                                ${emailAddress}
                              </label>
                            </li>
                          `,
                        )}
                        <li>
                          <label>
                            <input
                              name="useInvitedAddress"
                              type="radio"
                              value="no"
                              aria-controls="other-email-address-control"
                              ${match(form.useInvitedAddress)
                                .with({ right: 'no' }, () => 'checked')
                                .otherwise(() => '')}
                            />
                            ${t('aDifferentOne')()}
                          </label>
                          <div class="conditional" id="other-email-address-control">
                            <div ${rawHtml(E.isLeft(form.otherEmailAddress) ? 'class="error"' : '')}>
                              <label for="other-email-address" class="textarea">${t('whatIsYourEmailAddress')()}</label>

                              ${
                                E.isLeft(form.otherEmailAddress)
                                  ? html`
                                      <div class="error-message" id="other-email-address-error">
                                        <span class="visually-hidden"
                                          >${translate(locale, 'forms', 'errorPrefix')()}:</span
                                        >
                                        ${Match.valueTags(form.otherEmailAddress.left, {
                                  MissingE: () => t('enterYourEmailAddress')(),
                                  InvalidE: () =>
                                    t('enterAnEmailAddressInTheCorrectFormat')({
                                      exampleEmailAddress: html`<bdi translate="no">name@example.com</bdi>`,
                                    }),
                                })}
                                      </div>
                                    `
                                  : ''
                              }

                              <input
                                name="otherEmailAddress"
                                id="other-email-address"
                                type="text"
                                inputmode="email"
                                dir="ltr"
                                spellcheck="false"
                                autocomplete="email"
                                ${match(form.otherEmailAddress)
                                  .with({ right: P.select(P.string) }, value => html`value="${value}"`)
                                  .with({ right: undefined }, () => '')
                                  .with({ left: { _tag: 'MissingE' } }, () => '')
                                  .with(
                                    { left: { _tag: 'InvalidE', actual: P.select() } },
                                    value => html`value="${value}"`,
                                  )
                                  .exhaustive()}
                                ${
                                  E.isLeft(form.otherEmailAddress)
                                    ? html`aria-invalid="true" aria-errormessage="other-email-address-error"`
                                    : ''
                                }
                              />
                            </div>
                          </div>
                        </li>
                      </ol>
                    </fieldset>
                  </conditional-inputs>
                </div>
              `
            : html`
                <div ${rawHtml(E.isLeft(form.otherEmailAddress) ? 'class="error"' : '')}>
                  <h2><label for="other-email-address">${t('whatIsYourEmailAddress')()}</label></h2>

                  ${
                    E.isLeft(form.otherEmailAddress)
                      ? html`
                          <div class="error-message" id="other-email-address-error">
                            <span class="visually-hidden">${translate(locale, 'forms', 'errorPrefix')()}:</span>
                            ${Match.valueTags(form.otherEmailAddress.left, {
                            MissingE: () => t('enterYourEmailAddress')(),
                            InvalidE: () =>
                              t('enterAnEmailAddressInTheCorrectFormat')({
                                exampleEmailAddress: html`<bdi translate="no">name@example.com</bdi>`,
                              }),
                          })}
                          </div>
                        `
                      : ''
                  }

                  <input
                    name="otherEmailAddress"
                    id="other-email-address"
                    type="text"
                    inputmode="email"
                    dir="ltr"
                    spellcheck="false"
                    autocomplete="email"
                    ${match(form.otherEmailAddress)
                      .with({ right: P.select(P.string) }, value => html`value="${value}"`)
                      .with({ right: undefined }, () => '')
                      .with({ left: { _tag: 'MissingE' } }, () => '')
                      .with({ left: { _tag: 'InvalidE', actual: P.select() } }, value => html`value="${value}"`)
                      .exhaustive()}
                    ${E.isLeft(form.otherEmailAddress) ? html`aria-invalid="true" aria-errormessage="other-email-address-error"` : ''}
                  />
                </div>
              `
        }
        ${saveAndContinueButton(locale)}
      </form>
    `,
    canonical: Routes.AuthorInviteEnterEmailAddress.href({ reviewId }),
    skipToLabel: 'form',
    js: Array.isReadonlyArrayNonEmpty(invitedEmailAddresses)
      ? error
        ? ['conditional-inputs.js', 'error-summary.js']
        : ['conditional-inputs.js']
      : error
        ? ['error-summary.js']
        : [],
  })
}

const toErrorItems = (locale: SupportedLocale) => (form: EnterEmailAddressForm) => {
  const t = translate(locale, 'author-invite-flow')
  return html`
    ${
      E.isLeft(form.useInvitedAddress)
        ? html`
            <li>
              <a href="#use-invited-address-yes">
                ${Match.valueTags(form.useInvitedAddress.left, {
                  MissingE: t('selectTheEmailAddressYouWouldLikeToUse'),
                })}
              </a>
            </li>
          `
        : ''
    }
    ${
      E.isLeft(form.otherEmailAddress)
        ? html`
            <li>
              <a href="#other-email-address">
                ${Match.valueTags(form.otherEmailAddress.left, {
                  MissingE: () => t('enterYourEmailAddress')(),
                  InvalidE: () =>
                    t('enterAnEmailAddressInTheCorrectFormat')({
                      exampleEmailAddress: html`<bdi translate="no">name@example.com</bdi>`,
                    }),
                })}
              </a>
            </li>
          `
        : ''
    }
  `
}
