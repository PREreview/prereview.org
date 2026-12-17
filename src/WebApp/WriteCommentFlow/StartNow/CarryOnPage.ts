import { Match, UndefinedOr } from 'effect'
import type { PublishedPreprintReview } from '../../../Domain/PreprintReviews/index.ts'
import { html, plainText } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { PageResponse } from '../../Response/index.ts'

export const CarryOnPage = ({
  commentId,
  nextPage,
  prereview,
  locale,
}: {
  commentId: Uuid.Uuid
  nextPage: Routes.Route<{ commentId: Uuid.Uuid }>
  prereview: PublishedPreprintReview
  locale: SupportedLocale
}) =>
  PageResponse({
    title: plainText(translate(locale, 'write-comment-flow', 'writeCommentTitle')()),
    nav: html`
      <a href="${Routes.Review.href({ id: prereview.id })}" class="back"
        >${translate(locale, 'write-comment-flow', 'backToPrereview')()}</a
      >
    `,
    main: html`
      <h1>${translate(locale, 'write-comment-flow', 'writeCommentTitle')()}</h1>

      ${Match.valueTags(prereview.preprint, {
        AvailablePreprint: preprint => html`
          <p>
            ${translate(
              locale,
              'write-comment-flow',
              'carryOnMessage',
            )({
              preprint: html`<cite ${languageAttributesFor(preprint.language)}>${preprint.title}</cite>`,
            })}
          </p>
        `,
        NoLongerAvailablePreprint: () => html`
          <p ${languageAttributesFor('en')}>
            As you’ve already started a comment on this PREreview, we’ll take you to the next step so you can carry on.
          </p>
        `,
        WithdrawnPreprint: preprint =>
          UndefinedOr.match(preprint.title, {
            onUndefined: () => html`
              <p ${languageAttributesFor('en')}>
                As you’ve already started a comment on this PREreview, we’ll take you to the next step so you can carry
                on.
              </p>
            `,
            onDefined: title => html`
              <p>
                ${translate(
                  locale,
                  'write-comment-flow',
                  'carryOnMessage',
                )({
                  preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                })}
              </p>
            `,
          }),
      })}

      <a href="${nextPage.href({ commentId })}" role="button" draggable="false"
        >${translate(locale, 'forms', 'continueButton')()}</a
      >
    `,
    canonical: Routes.WriteCommentStartNow.href({ id: prereview.id }),
  })
