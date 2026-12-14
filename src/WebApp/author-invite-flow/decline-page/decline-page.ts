import { Array, flow, Match, pipe, UndefinedOr } from 'effect'
import { format } from 'fp-ts-routing'
import { match } from 'ts-pattern'
import type { Prereview } from '../../../Domain/PreprintReviews/index.ts'
import { fixHeadingLevels, type Html, html, plainText, rawHtml } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import { type SupportedLocale, translate } from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import { authorInviteDeclineMatch, profileMatch } from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { renderDate } from '../../../time.ts'
import { ProfileId } from '../../../types/index.ts'
import type { Name } from '../../../types/Name.ts'
import type { OrcidId } from '../../../types/OrcidId.ts'
import { isPseudonym } from '../../../types/Pseudonym.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { PageResponse } from '../../Response/index.ts'

export const declinePage = ({
  inviteId,
  locale,
  review,
}: {
  inviteId: Uuid
  locale: SupportedLocale
  review: Prereview
}) =>
  PageResponse({
    status: StatusCodes.OK,
    title: plainText(translate(locale, 'author-invite-flow', 'declineTheInvitation')()),
    main: html`
      <form method="post" action="${format(authorInviteDeclineMatch.formatter, { id: inviteId })}" novalidate>
        <h1>${translate(locale, 'author-invite-flow', 'declineTheInvitation')()}</h1>

        <article class="preview" tabindex="0" aria-labelledby="prereview-title">
          <header>
            <h2 id="prereview-title">
              ${Match.valueTags(review.preprint, {
                AvailablePreprint: preprint =>
                  translate(
                    locale,
                    'review-page',
                    review.structured ? 'structuredReviewTitle' : 'reviewTitle',
                  )({
                    preprint: html`<cite ${languageAttributesFor(preprint.language)}>${preprint.title}</cite>`,
                  }),
                NoLongerAvailablePreprint: () =>
                  review.structured
                    ? html`<span ${languageAttributesFor('en')}
                        >Structured PREreview of a preprint that’s no longer available</span
                      >`
                    : html`<span ${languageAttributesFor('en')}
                        >PREreview of a preprint that’s no longer available</span
                      >`,
                WithdrawnPreprint: preprint =>
                  UndefinedOr.match(preprint.title, {
                    onUndefined: () =>
                      review.structured
                        ? html`<span ${languageAttributesFor('en')}>Structured PREreview of a withdrawn preprint</span>`
                        : html`<span ${languageAttributesFor('en')}>PREreview of a withdrawn preprint</span>`,
                    onDefined: title =>
                      translate(
                        locale,
                        'review-page',
                        review.structured ? 'structuredReviewTitle' : 'reviewTitle',
                      )({
                        preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                      }),
                  }),
              })}
            </h2>

            <div class="byline">
              ${
                review.club
                  ? translate(
                      locale,
                      'review-page',
                      'clubReviewAuthors',
                    )({
                      authors: pipe(
                        review.authors.named,
                        Array.map(displayAuthor),
                        Array.appendAll(
                          review.authors.anonymous > 0
                            ? [
                                translate(
                                  locale,
                                  'review-page',
                                  'otherAuthors',
                                )({ otherAuthors: review.authors.anonymous }),
                              ]
                            : [],
                        ),
                        formatList(locale),
                      ),
                      club: html`<a
                        href="${Routes.ClubProfile.href({ slug: review.club.slug })}"
                        ${languageAttributesFor(review.club.language)}
                        >${review.club.name}</a
                      >`,
                      hide: text => html`<span class="visually-hidden">${text}</span>`,
                    })
                  : translate(
                      locale,
                      'review-page',
                      'reviewAuthors',
                    )({
                      authors: pipe(
                        review.authors.named,
                        Array.map(displayAuthor),
                        Array.appendAll(
                          review.authors.anonymous > 0
                            ? [
                                translate(
                                  locale,
                                  'review-page',
                                  'otherAuthors',
                                )({ otherAuthors: review.authors.anonymous }),
                              ]
                            : [],
                        ),
                        formatList(locale),
                      ),
                      hide: text => html`<span class="visually-hidden">${text}</span>`,
                    })
              }
            </div>

            <dl>
              <div>
                <dt>${translate(locale, 'review-page', 'published')()}</dt>
                <dd>${renderDate(locale)(review.published)}</dd>
              </div>
              <div>
                <dt translate="no">DOI</dt>
                <dd class="doi" dir="auto" translate="no">${review.doi}</dd>
              </div>
              <div>
                <dt>${translate(locale, 'review-page', 'license')()}</dt>
                <dd>
                  ${match(review.license)
                    .with(
                      'CC0-1.0',
                      () => html`
                        <a href="https://creativecommons.org/publicdomain/zero/1.0/">
                          <dfn>
                            <abbr title="${translate(locale, 'review-page', 'licenseCcZero10')()}"
                              ><bdi translate="no">CC0 1.0</bdi></abbr
                            >
                          </dfn>
                        </a>
                      `,
                    )
                    .with(
                      'CC-BY-4.0',
                      () => html`
                        <a href="https://creativecommons.org/licenses/by/4.0/">
                          <dfn>
                            <abbr title="${translate(locale, 'review-page', 'licenseCcBy40')()}"
                              ><bdi translate="no">CC BY 4.0</bdi></abbr
                            >
                          </dfn>
                        </a>
                      `,
                    )
                    .exhaustive()}
                </dd>
              </div>
            </dl>
          </header>

          <div ${review.language ? languageAttributesFor(review.language) : ''}>
            ${fixHeadingLevels(1, review.text)}
          </div>

          ${
            review.addendum
              ? html`
                  <h2>${translate(locale, 'review-page', 'addendumTitle')()}</h2>

                  ${fixHeadingLevels(2, review.addendum)}
                `
              : ''
          }
        </article>

        <p>${translate(locale, 'author-invite-flow', 'invitedToAppear')()}</p>

        <p>${translate(locale, 'author-invite-flow', 'youCanDecline')()}</p>

        <button>${translate(locale, 'author-invite-flow', 'declineTheInvitation')()}</button>
      </form>
    `,
    skipToLabel: 'form',
    canonical: format(authorInviteDeclineMatch.formatter, { id: inviteId }),
    allowRobots: false,
  })

function displayAuthor({ name, orcid }: { name: Name; orcid?: OrcidId }) {
  if (orcid) {
    return html`<a
      href="${format(profileMatch.formatter, { profile: ProfileId.forOrcid(orcid) })}"
      class="orcid"
      dir="auto"
      >${name}</a
    >`
  }

  if (isPseudonym(name)) {
    return html`<a href="${format(profileMatch.formatter, { profile: ProfileId.forPseudonym(name) })}" dir="auto"
      >${name}</a
    >`
  }

  return html`<bdi>${name}</bdi>`
}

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
