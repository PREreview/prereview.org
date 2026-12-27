import { Array, flow, Match, pipe, Struct, UndefinedOr } from 'effect'
import * as Datasets from '../../Domain/Datasets/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../Domain/Prereviewers/index.ts'
import type { RecentDatasetPrereview } from '../../Domain/Prereviews/index.ts'
import { type Html, html, rawHtml } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { type SupportedLocale, translate } from '../../locales/index.ts'
import * as Routes from '../../routes.ts'
import { renderDate } from '../../time.ts'
import type { Name } from '../../types/Name.ts'
import type { NonEmptyString } from '../../types/NonEmptyString.ts'
import { getSubfieldName } from '../../types/subfield.ts'
import type { Prereviews } from './prereviews.ts'

export function renderListOfPrereviews(prereviews: Prereviews, name: Name | undefined, locale: SupportedLocale) {
  return Array.match(prereviews, {
    onEmpty: () => html`
      <div class="inset">
        <p>
          ${
            name !== undefined
              ? translate(locale, 'profile-page', 'noResults')({ name })
              : translate(locale, 'profile-page', 'noResultsAnonymous')()
          }
        </p>

        <p>${translate(locale, 'profile-page', 'appearHere')()}</p>
      </div>
    `,
    onNonEmpty: prereviews => html`
      <ol class="cards">
        ${prereviews.map(
          Match.valueTags({
            RecentPreprintPrereview: prereview => html`
              <li>
                <article>
                  <a href="${Routes.Review.href({ id: prereview.id })}">
                    ${Match.valueTags(prereview.preprint, {
                      AvailablePreprint: preprint =>
                        prereview.club
                          ? translate(
                              locale,
                              'reviews-list',
                              'clubReviewText',
                            )({
                              club: html`<b ${languageAttributesFor(prereview.club.language)}
                                >${prereview.club.name}</b
                              >`,
                              numberOfReviewers: prereview.reviewers.named.length + prereview.reviewers.anonymous,
                              reviewers: pipe(
                                prereview.reviewers.named,
                                Array.appendAll(
                                  prereview.reviewers.anonymous > 0
                                    ? [
                                        translate(
                                          locale,
                                          'reviews-list',
                                          'otherAuthors',
                                        )({ number: prereview.reviewers.anonymous }),
                                      ]
                                    : [],
                                ),
                                Array.map(name => html`<b dir="auto">${name}</b>`),
                                formatList(locale),
                              ),
                              preprint: html`<cite ${languageAttributesFor(preprint.language)}
                                >${preprint.title}</cite
                              >`,
                            })
                          : translate(
                              locale,
                              'reviews-list',
                              'reviewText',
                            )({
                              numberOfReviewers: prereview.reviewers.named.length + prereview.reviewers.anonymous,
                              reviewers: pipe(
                                prereview.reviewers.named,
                                Array.appendAll(
                                  prereview.reviewers.anonymous > 0
                                    ? [
                                        translate(
                                          locale,
                                          'reviews-list',
                                          'otherAuthors',
                                        )({ number: prereview.reviewers.anonymous }),
                                      ]
                                    : [],
                                ),
                                Array.map(name => html`<b dir="auto">${name}</b>`),
                                formatList(locale),
                              ),
                              preprint: html`<cite ${languageAttributesFor(preprint.language)}
                                >${preprint.title}</cite
                              >`,
                            }),
                      NoLongerAvailablePreprint: () =>
                        prereview.club
                          ? html`<span ${languageAttributesFor('en')}
                              >${pipe(
                                prereview.reviewers.named,
                                Array.appendAll(
                                  prereview.reviewers.anonymous > 0
                                    ? [
                                        translate(
                                          locale,
                                          'reviews-list',
                                          'otherAuthors',
                                        )({ number: prereview.reviewers.anonymous }),
                                      ]
                                    : [],
                                ),
                                Array.map(name => html`<b dir="auto">${name}</b>`),
                                formatList(locale),
                              )}
                              of
                              ${html`<b ${languageAttributesFor(prereview.club.language)}>${prereview.club.name}</b>`}
                              reviewed a preprint that’s no longer available</span
                            >`
                          : html`<span ${languageAttributesFor('en')}
                              >${pipe(
                                prereview.reviewers.named,
                                Array.appendAll(
                                  prereview.reviewers.anonymous > 0
                                    ? [
                                        translate(
                                          locale,
                                          'reviews-list',
                                          'otherAuthors',
                                        )({ number: prereview.reviewers.anonymous }),
                                      ]
                                    : [],
                                ),
                                Array.map(name => html`<b dir="auto">${name}</b>`),
                                formatList(locale),
                              )}
                              reviewed a preprint that’s no longer available</span
                            >`,
                      WithdrawnPreprint: preprint =>
                        UndefinedOr.match(preprint.title, {
                          onUndefined: () =>
                            prereview.club
                              ? html`<span ${languageAttributesFor('en')}
                                  >${pipe(
                                    prereview.reviewers.named,
                                    Array.appendAll(
                                      prereview.reviewers.anonymous > 0
                                        ? [
                                            translate(
                                              locale,
                                              'reviews-list',
                                              'otherAuthors',
                                            )({ number: prereview.reviewers.anonymous }),
                                          ]
                                        : [],
                                    ),
                                    Array.map(name => html`<b dir="auto">${name}</b>`),
                                    formatList(locale),
                                  )}
                                  of
                                  ${html`<b ${languageAttributesFor(prereview.club.language)}>${prereview.club.name}</b>`}
                                  reviewed a withdrawn preprint</span
                                >`
                              : html`<span ${languageAttributesFor('en')}
                                  >${pipe(
                                    prereview.reviewers.named,
                                    Array.appendAll(
                                      prereview.reviewers.anonymous > 0
                                        ? [
                                            translate(
                                              locale,
                                              'reviews-list',
                                              'otherAuthors',
                                            )({ number: prereview.reviewers.anonymous }),
                                          ]
                                        : [],
                                    ),
                                    Array.map(name => html`<b dir="auto">${name}</b>`),
                                    formatList(locale),
                                  )}
                                  reviewed a withdrawn preprint</span
                                >`,
                          onDefined: title =>
                            prereview.club
                              ? translate(
                                  locale,
                                  'reviews-list',
                                  'clubReviewText',
                                )({
                                  club: html`<b ${languageAttributesFor(prereview.club.language)}
                                    >${prereview.club.name}</b
                                  >`,
                                  numberOfReviewers: prereview.reviewers.named.length + prereview.reviewers.anonymous,
                                  reviewers: pipe(
                                    prereview.reviewers.named,
                                    Array.appendAll(
                                      prereview.reviewers.anonymous > 0
                                        ? [
                                            translate(
                                              locale,
                                              'reviews-list',
                                              'otherAuthors',
                                            )({ number: prereview.reviewers.anonymous }),
                                          ]
                                        : [],
                                    ),
                                    Array.map(name => html`<b dir="auto">${name}</b>`),
                                    formatList(locale),
                                  ),
                                  preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                                })
                              : translate(
                                  locale,
                                  'reviews-list',
                                  'reviewText',
                                )({
                                  numberOfReviewers: prereview.reviewers.named.length + prereview.reviewers.anonymous,
                                  reviewers: pipe(
                                    prereview.reviewers.named,
                                    Array.appendAll(
                                      prereview.reviewers.anonymous > 0
                                        ? [
                                            translate(
                                              locale,
                                              'reviews-list',
                                              'otherAuthors',
                                            )({ number: prereview.reviewers.anonymous }),
                                          ]
                                        : [],
                                    ),
                                    Array.map(name => html`<b dir="auto">${name}</b>`),
                                    formatList(locale),
                                  ),
                                  preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                                }),
                        }),
                    })}
                  </a>

                  ${
                    prereview.subfields.length > 0
                      ? html`
                          <ul class="categories">
                            ${prereview.subfields.map(subfield => html`<li>${getSubfieldName(subfield, locale)}</li>`)}
                          </ul>
                        `
                      : ''
                  }

                  <dl>
                    <dt>${translate(locale, 'reviews-list', 'reviewPublished')()}</dt>
                    <dd>${renderDate(locale)(prereview.published)}</dd>
                    ${Match.valueTags(prereview.preprint, {
                      AvailablePreprint: preprint => html`
                        <dt>${translate(locale, 'reviews-list', 'reviewServer')()}</dt>
                        <dd>${Preprints.getServerName(preprint.id)}</dd>
                      `,
                      NoLongerAvailablePreprint: () => '',
                      WithdrawnPreprint: preprint => html`
                        <dt>${translate(locale, 'reviews-list', 'reviewServer')()}</dt>
                        <dd>${Preprints.getServerName(preprint.id)}</dd>
                      `,
                    })}
                  </dl>
                </article>
              </li>
            `,
            RecentDatasetPrereview: prereview => html`
              <li>
                <article>
                  <a href="${Routes.DatasetReview.href({ datasetReviewId: prereview.id })}">
                    ${
                      prereview.club
                        ? translate(
                            locale,
                            'dataset-reviews-list',
                            'reviewTextInClub',
                          )({
                            club: html`<b ${languageAttributesFor(prereview.club.language)}>${prereview.club.name}</b>`,
                            numberOfReviewers: 1 + prereview.otherAuthors.length + prereview.anonymousAuthors,
                            reviewer: authorList(prereview, locale),
                            dataset: html`<cite ${languageAttributesFor(prereview.dataset.language)}
                              >${prereview.dataset.title}</cite
                            >`,
                          })
                        : translate(
                            locale,
                            'dataset-reviews-list',
                            'reviewText',
                          )({
                            numberOfReviewers: 1 + prereview.otherAuthors.length + prereview.anonymousAuthors,
                            reviewer: authorList(prereview, locale),
                            dataset: html`<cite ${languageAttributesFor(prereview.dataset.language)}
                              >${prereview.dataset.title}</cite
                            >`,
                          })
                    }
                  </a>

                  <dl>
                    <dt>${translate(locale, 'dataset-reviews-list', 'reviewPublished')()}</dt>
                    <dd>${renderDate(locale)(prereview.published)}</dd>
                    <dt>${translate(locale, 'dataset-reviews-list', 'repository')()}</dt>
                    <dd>${Datasets.getRepositoryName(prereview.dataset.id)}</dd>
                  </dl>
                </article>
              </li>
            `,
          }),
        )}
      </ol>
    `,
  })
}

const authorList = (datasetReview: RecentDatasetPrereview, locale: SupportedLocale) => {
  const list: Array.NonEmptyArray<Html | NonEmptyString> = Array.map(
    Array.make(datasetReview.author, ...datasetReview.otherAuthors),
    displayPersona,
  )

  if (datasetReview.anonymousAuthors > 0) {
    list.push(translate(locale, 'dataset-reviews-list', 'otherAuthors')({ number: datasetReview.anonymousAuthors }))
  }

  return formatList(locale)(Array.map(list, name => html`<b dir="auto">${name}</b>`))
}

const displayPersona = Prereviewers.matchPersona({
  onPublic: Struct.get('displayName'),
  onPseudonym: Struct.get('pseudonym'),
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
