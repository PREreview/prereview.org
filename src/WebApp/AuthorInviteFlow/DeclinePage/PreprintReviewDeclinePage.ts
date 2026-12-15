import { Array, flow, Match, pipe, UndefinedOr } from 'effect'
import { format } from 'fp-ts-routing'
import type { PublishedPreprintReview } from '../../../Domain/PreprintReviews/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { html, plainText, rawHtml, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { translate, type SupportedLocale } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { renderDate } from '../../../time.ts'
import { ProfileId, Temporal } from '../../../types/index.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { PageResponse } from '../../Response/index.ts'

export const renderPreprintReviewDeclinePage = ({
  locale,
  invitationId,
  review,
}: {
  locale: SupportedLocale
  invitationId: Uuid
  review: PublishedPreprintReview
}) => {
  const t = translate(locale, 'author-invite-flow')
  const structured = review.content._tag === 'Structured'
  const published =
    review.published instanceof Temporal.Instant
      ? review.published.toZonedDateTimeISO('UTC').toPlainDate()
      : review.published

  return PageResponse({
    status: StatusCodes.OK,
    title: plainText(t('declineTheInvitation')()),
    main: html`
      <form method="post" action="${Routes.AuthorInviteDecline.href({ invitationId })}" novalidate>
        <h1>${t('declineTheInvitation')()}</h1>

        <article class="preview" tabindex="0" aria-labelledby="prereview-title">
          <header>
            <h2 id="prereview-title">
              ${Match.valueTags(review.preprint, {
                AvailablePreprint: preprint =>
                  t(
                    'review-page',
                    structured ? 'structuredReviewTitle' : 'reviewTitle',
                  )({
                    preprint: html`<cite ${languageAttributesFor(preprint.language)}>${preprint.title}</cite>`,
                  }),
                NoLongerAvailablePreprint: () =>
                  structured
                    ? html`<span ${languageAttributesFor('en')}
                        >Structured PREreview of a preprint that’s no longer available</span
                      >`
                    : html`<span ${languageAttributesFor('en')}
                        >PREreview of a preprint that’s no longer available</span
                      >`,
                WithdrawnPreprint: preprint =>
                  UndefinedOr.match(preprint.title, {
                    onUndefined: () =>
                      structured
                        ? html`<span ${languageAttributesFor('en')}>Structured PREreview of a withdrawn preprint</span>`
                        : html`<span ${languageAttributesFor('en')}>PREreview of a withdrawn preprint</span>`,
                    onDefined: title =>
                      t(
                        'review-page',
                        structured ? 'structuredReviewTitle' : 'reviewTitle',
                      )({
                        preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                      }),
                  }),
              })}
            </h2>

            <div class="byline">
              ${
                review.club
                  ? t(
                      'review-page',
                      'clubReviewAuthors',
                    )({
                      authors: authorList(review, locale),
                      club: html`<a
                        href="${Routes.ClubProfile.href({ slug: review.club.slug })}"
                        ${languageAttributesFor(review.club.language)}
                        >${review.club.name}</a
                      >`,
                      hide: text => html`<span class="visually-hidden">${text}</span>`,
                    })
                  : t(
                      'review-page',
                      'reviewAuthors',
                    )({
                      authors: authorList(review, locale),
                      hide: text => html`<span class="visually-hidden">${text}</span>`,
                    })
              }
            </div>

            <dl>
              <div>
                <dt>${t('review-page', 'published')()}</dt>
                <dd>${renderDate(locale)(published)}</dd>
              </div>
              <div>
                <dt translate="no">DOI</dt>
                <dd class="doi" dir="auto" translate="no">${review.doi}</dd>
              </div>
              <div>
                <dt>${t('review-page', 'license')()}</dt>
                <dd>
                  ${pipe(
                    Match.value(review.license),
                    Match.when(
                      'CC0-1.0',
                      () => html`
                        <a href="https://creativecommons.org/publicdomain/zero/1.0/">
                          <dfn>
                            <abbr title="${t('review-page', 'licenseCcZero10')()}"
                              ><bdi translate="no">CC0 1.0</bdi></abbr
                            >
                          </dfn>
                        </a>
                      `,
                    ),
                    Match.when(
                      'CC-BY-4.0',
                      () => html`
                        <a href="https://creativecommons.org/licenses/by/4.0/">
                          <dfn>
                            <abbr title="${t('review-page', 'licenseCcBy40')()}"
                              ><bdi translate="no">CC BY 4.0</bdi></abbr
                            >
                          </dfn>
                        </a>
                      `,
                    ),
                    Match.exhaustive,
                  )}
                </dd>
              </div>
            </dl>
          </header>
        </article>

        <p>${t('invitedToAppear')()}</p>

        <p>${t('youCanDecline')()}</p>

        <button>${t('declineTheInvitation')()}</button>
      </form>
    `,
    skipToLabel: 'form',
    canonical: Routes.AuthorInviteDecline.href({ invitationId }),
    allowRobots: false,
  })
}

const authorList = (review: PublishedPreprintReview, locale: SupportedLocale) =>
  pipe(
    review.authors.named,
    Array.map(displayAuthor),
    Array.appendAll(
      review.authors.anonymous > 0
        ? [translate(locale, 'review-page', 'otherAuthors')({ otherAuthors: review.authors.anonymous })]
        : [],
    ),
    formatList(locale),
  )

const displayAuthor = Prereviewers.matchPersona({
  onPublic: persona =>
    html`<a
      href="${format(Routes.profileMatch.formatter, { profile: ProfileId.forPersona(persona) })}"
      class="orcid"
      dir="auto"
      >${persona.displayName}</a
    >`,
  onPseudonym: persona =>
    html`<a href="${format(Routes.profileMatch.formatter, { profile: ProfileId.forPersona(persona) })}" dir="auto"
      >${persona.pseudonym}</a
    >`,
})

function formatList(
  ...args: ConstructorParameters<typeof Intl.ListFormat>
): (list: Array.NonEmptyReadonlyArray<Html | string>) => Html {
  const formatter = new Intl.ListFormat(...args)

  return flow(
    Array.map(item => html`${item}`.toString()),
    list => formatter.format(list),
    rawHtml,
  )
}
