import { Array, Data, Match, Option, pipe, Result, Schema, String } from 'effect'
import { UrlParams } from 'effect/http'
import { html, plainText, rawHtml } from '../../../html.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { errorPrefix, errorSummary, saveAndContinueButton } from '../../../shared-translation-elements.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { type EmailAddress, isEmailAddress } from '../../../types/EmailAddress.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import { StreamlinePageResponse } from '../../Response/index.ts'

export interface EnterEmailAddressForm {
  readonly useInvitedAddress: Result.Result<Uuid | 'no' | undefined, Missing>
  readonly otherEmailAddress: Result.Result<EmailAddress | undefined, Missing | Invalid>
}

export class Missing extends Data.TaggedError('Missing') {}

export class Invalid extends Data.TaggedError('Invalid')<{ value: string }> {}

export class InvalidForm extends Data.TaggedClass('InvalidForm')<EnterEmailAddressForm> {}

export class UseInvitedAddress extends Data.TaggedClass('UseInvitedAddress')<{ invitationId: Uuid }> {}

export class UseOtherAddress extends Data.TaggedClass('UseOtherAddress')<{ emailAddress: EmailAddress }> {}

export const fromBody = (
  body: UrlParams.UrlParams,
  { hasInvitedAddresses }: { hasInvitedAddresses: boolean },
): InvalidForm | UseInvitedAddress | UseOtherAddress => {
  const useInvitedAddress: Result.Result<Uuid | 'no', Missing> = hasInvitedAddresses
    ? pipe(
        UrlParams.getFirst(body, 'useInvitedAddress'),
        Option.flatMap((value): Option.Option<Uuid | 'no'> =>
          value === 'no' ? Option.some('no') : Schema.decodeOption(UuidSchema)(value),
        ),
        Result.fromOption(() => new Missing()),
      )
    : Result.succeed('no')

  if (Result.isSuccess(useInvitedAddress) && useInvitedAddress.success !== 'no') {
    return new UseInvitedAddress({ invitationId: useInvitedAddress.success })
  }

  const otherEmailAddress: Result.Result<EmailAddress | undefined, Missing | Invalid> = Result.isSuccess(
    useInvitedAddress,
  )
    ? pipe(
        UrlParams.getFirst(body, 'otherEmailAddress'),
        Option.map(String.trim),
        Option.filter(String.isNonEmpty),
        Result.fromOption(() => new Missing()),
        Result.filterOrFail(isEmailAddress, value => new Invalid({ value })),
      )
    : Result.succeed(undefined)

  if (Result.isSuccess(otherEmailAddress) && otherEmailAddress.success !== undefined) {
    return new UseOtherAddress({ emailAddress: otherEmailAddress.success })
  }

  return new InvalidForm({ useInvitedAddress, otherEmailAddress })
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
  const error = Result.isFailure(form.useInvitedAddress) || Result.isFailure(form.otherEmailAddress)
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
                <div ${rawHtml(Result.isFailure(form.useInvitedAddress) ? 'class="error"' : '')}>
                  <conditional-inputs>
                    <fieldset
                      role="group"
                      aria-describedby="use-invited-address-tip"
                      ${rawHtml(
                        Result.isFailure(form.useInvitedAddress)
                          ? 'aria-invalid="true" aria-errormessage="use-invited-address-error"'
                          : '',
                      )}
                    >
                      <legend>
                        <h2>${t('whatEmailAddressShouldWeUse')()}</h2>
                      </legend>

                      ${
                        Result.isFailure(form.useInvitedAddress)
                          ? html`
                              <div class="error-message" id="use-invited-address-error">
                                <span class="visually-hidden">${translate(locale, 'forms', 'errorPrefix')()}:</span>
                                ${Match.valueTags(form.useInvitedAddress.failure, {
                                  Missing: t('selectTheEmailAddressYouWouldLikeToUse'),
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
                                  ${isChosen(form, invitationId) ? 'checked' : ''}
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
                              ${isChosen(form, 'no') ? 'checked' : ''}
                            />
                            ${t('aDifferentOne')()}
                          </label>
                          <div class="conditional" id="other-email-address-control">
                            <div ${rawHtml(Result.isFailure(form.otherEmailAddress) ? 'class="error"' : '')}>
                              <label for="other-email-address" class="textarea">${t('whatIsYourEmailAddress')()}</label>

                              ${
                                Result.isFailure(form.otherEmailAddress)
                                  ? html`
                                      <div class="error-message" id="other-email-address-error">
                                        <span class="visually-hidden"
                                          >${translate(locale, 'forms', 'errorPrefix')()}:</span
                                        >
                                        ${Match.valueTags(form.otherEmailAddress.failure, {
                                          Missing: () => t('enterYourEmailAddress')(),
                                          Invalid: () =>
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
                                ${otherEmailAddressValue(form)}
                                ${
                                  Result.isFailure(form.otherEmailAddress)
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
                <div ${rawHtml(Result.isFailure(form.otherEmailAddress) ? 'class="error"' : '')}>
                  <h2><label for="other-email-address">${t('whatIsYourEmailAddress')()}</label></h2>

                  ${
                    Result.isFailure(form.otherEmailAddress)
                      ? html`
                          <div class="error-message" id="other-email-address-error">
                            <span class="visually-hidden">${translate(locale, 'forms', 'errorPrefix')()}:</span>
                            ${Match.valueTags(form.otherEmailAddress.failure, {
                              Missing: () => t('enterYourEmailAddress')(),
                              Invalid: () =>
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
                    ${otherEmailAddressValue(form)}
                    ${Result.isFailure(form.otherEmailAddress) ? html`aria-invalid="true" aria-errormessage="other-email-address-error"` : ''}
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
      Result.isFailure(form.useInvitedAddress)
        ? html`
            <li>
              <a href="#use-invited-address-yes">
                ${Match.valueTags(form.useInvitedAddress.failure, {
                  Missing: t('selectTheEmailAddressYouWouldLikeToUse'),
                })}
              </a>
            </li>
          `
        : ''
    }
    ${
      Result.isFailure(form.otherEmailAddress)
        ? html`
            <li>
              <a href="#other-email-address">
                ${Match.valueTags(form.otherEmailAddress.failure, {
                  Missing: () => t('enterYourEmailAddress')(),
                  Invalid: () =>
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

const isChosen = (form: EnterEmailAddressForm, value: Uuid | 'no') =>
  Result.isSuccess(form.useInvitedAddress) && form.useInvitedAddress.success === value

const otherEmailAddressValue = (form: EnterEmailAddressForm) =>
  Result.match(form.otherEmailAddress, {
    onSuccess: value => (value === undefined ? '' : html`value="${value}"`),
    onFailure: error => (error._tag === 'Invalid' ? html`value="${error.value}"` : ''),
  })
