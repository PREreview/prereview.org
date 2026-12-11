import { Array, flow, identity, Match, pipe, Struct, UndefinedOr } from 'effect'
import { format } from 'fp-ts-routing'
import * as Datasets from '../../Domain/Datasets/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import * as Prereviewers from '../../Domain/Prereviewers/index.ts'
import type * as Prereviews from '../../Domain/Prereviews/index.ts'
import type * as ReviewRequests from '../../Domain/ReviewRequests/index.ts'
import { type Html, html, plainText, rawHtml } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { type SupportedLocale, translate } from '../../locales/index.ts'
import assets from '../../manifest.json' with { type: 'json' }
import * as Routes from '../../routes.ts'
import { reviewAPreprintMatch, reviewsMatch, writeReviewMatch } from '../../routes.ts'
import { renderDate } from '../../time.ts'
import type { NonEmptyString } from '../../types/NonEmptyString.ts'
import { getSubfieldName } from '../../types/subfield.ts'
import { PageResponse } from '../Response/index.ts'

export const createPage = ({
  locale,
  recentPrereviews,
  recentReviewRequests,
  statistics,
  publicUrl,
}: {
  locale: SupportedLocale
  recentPrereviews: ReadonlyArray<Prereviews.RecentPreprintPrereview | Prereviews.RecentDatasetPrereview>
  recentReviewRequests: ReadonlyArray<ReviewRequests.RecentReviewRequest>
  statistics: { prereviews: number; servers: number; users: number }
  publicUrl: URL
}) =>
  PageResponse({
    title: plainText`⁨PREreview⁩: ${translate(locale, 'home-page', 'slogan')({ swoosh: identity })}`,
    main: html`
      <div class="hero">
        <div>
          <h1>${translate(locale, 'home-page', 'slogan')({ swoosh: text => html`<em>${text}</em>` })}</h1>
          <p>${translate(locale, 'home-page', 'heroText')()}</p>

          <div class="button-group">
            <a href="${format(reviewAPreprintMatch.formatter, {})}" class="button"
              >${translate(locale, 'home-page', 'reviewPreprintButton')()}</a
            >
            <a href="${Routes.RequestAReview}">${translate(locale, 'home-page', 'requestReviewButton')()}</a>
            <a href="${Routes.ReviewADataset}">${translate(locale, 'home-page', 'reviewDatasetLink')()}</a>
          </div>
        </div>
        <img
          src="${assets['stool.svg'].path}"
          width="${assets['stool.svg'].width}"
          height="${assets['stool.svg'].height}"
          alt=""
        />
      </div>

      <div class="sections">
        <section aria-labelledby="training-title">
          <h2 id="training-title">${translate(locale, 'home-page', 'trainingTitle')()}</h2>

          <p>${translate(locale, 'home-page', 'trainingText')()}</p>

          <a href="${Routes.Trainings}">${translate(locale, 'home-page', 'trainingLink')()}</a>
        </section>

        <section aria-labelledby="live-reviews-title">
          <h2 id="live-reviews-title">${translate(locale, 'home-page', 'liveReviewsTitle')()}</h2>

          <p>${translate(locale, 'home-page', 'liveReviewsText')()}</p>

          <a href="${Routes.LiveReviews}">${translate(locale, 'home-page', 'liveReviewsLink')()}</a>
        </section>

        <section aria-labelledby="clubs-title">
          <h2 id="clubs-title">${translate(locale, 'home-page', 'clubsTitle')()}</h2>

          <p>${translate(locale, 'home-page', 'clubsText')()}</p>

          <a href="${Routes.Clubs}">${translate(locale, 'home-page', 'clubsLink')()}</a>
        </section>
      </div>

      <section class="peer-review-week" aria-labelledby="peer-review-week-title">
        <h2 id="peer-review-week-title" class="visually-hidden">
          ${translate(locale, 'home-page', 'peerReviewWeek2026Title')()}
        </h2>

        <img
          src="${assets['peer-review-week.png'].path}"
          width="${assets['peer-review-week.png'].width}"
          height="${assets['peer-review-week.png'].height}"
          loading="lazy"
          alt=""
        />

        <div>
          <p>${translate(locale, 'home-page', 'peerReviewWeek2026Text')()}</p>

          <a href="https://sites.google.com/prereview.org/review-a-thon/participating-clubs" class="forward"
            >${translate(locale, 'home-page', 'peerReviewWeek2026Link')()}</a
          >
        </div>
      </section>

      <section class="mission" aria-labelledby="mission-title">
        <div>
          <h2 id="mission-title">${translate(locale, 'home-page', 'missionTitle')()}</h2>

          <p>${translate(locale, 'home-page', 'missionText')()}</p>

          <a href="${Routes.AboutUs}" class="button">${translate(locale, 'home-page', 'missionLink')()}</a>
        </div>
      </section>

      ${Array.match(recentPrereviews, {
        onEmpty: () => '',
        onNonEmpty: prereviews => html`
          <section aria-labelledby="recent-prereviews-title">
            <header>
              <h2 id="recent-prereviews-title">${translate(locale, 'home-page', 'reviewsTitle')()}</h2>
            </header>

            <ol class="cards" aria-labelledby="recent-prereviews-title" tabindex="0">
              ${prereviews.map(
                Match.valueTags({
                  RecentPreprintPrereview: prereview => html`
                    <li>
                      <article aria-labelledby="prereview-${prereview.id}-title">
                        <h3 id="prereview-${prereview.id}-title" class="visually-hidden">
                          ${Match.valueTags(prereview.preprint, {
                            AvailablePreprint: preprint =>
                              translate(
                                locale,
                                'reviews-list',
                                'reviewTitle',
                              )({
                                preprint: html`<cite ${languageAttributesFor(preprint.language)}
                                  >${preprint.title}</cite
                                >`,
                              }),
                            NoLongerAvailablePreprint: () =>
                              html`<span ${languageAttributesFor('en')}
                                >PREreview of a preprint that’s no longer available</span
                              >`,
                            WithdrawnPreprint: preprint =>
                              UndefinedOr.match(preprint.title, {
                                onUndefined: () =>
                                  html`<span ${languageAttributesFor('en')}>PREreview of a withdrawn preprint</span>`,
                                onDefined: title =>
                                  translate(
                                    locale,
                                    'reviews-list',
                                    'reviewTitle',
                                  )({
                                    preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                                  }),
                              }),
                          })}
                        </h3>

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
                                      formatList(locale),
                                    )}
                                    of
                                    ${html`<b ${languageAttributesFor(prereview.club.language)}
                                      >${prereview.club.name}</b
                                    >`}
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
                                          formatList(locale),
                                        )}
                                        of
                                        ${html`<b ${languageAttributesFor(prereview.club.language)}
                                          >${prereview.club.name}</b
                                        >`}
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
                                        numberOfReviewers:
                                          prereview.reviewers.named.length + prereview.reviewers.anonymous,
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
                                          formatList(locale),
                                        ),
                                        preprint: html`<cite ${languageAttributesFor(title.language)}
                                          >${title.text}</cite
                                        >`,
                                      })
                                    : translate(
                                        locale,
                                        'reviews-list',
                                        'reviewText',
                                      )({
                                        numberOfReviewers:
                                          prereview.reviewers.named.length + prereview.reviewers.anonymous,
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
                                          formatList(locale),
                                        ),
                                        preprint: html`<cite ${languageAttributesFor(title.language)}
                                          >${title.text}</cite
                                        >`,
                                      }),
                              }),
                          })}
                        </a>

                        ${
                          prereview.subfields.length > 0
                            ? html`
                                <ul class="categories">
                                  ${prereview.subfields.map(
                                    subfield => html`<li>${getSubfieldName(subfield, locale)}</li>`,
                                  )}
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
                      <article aria-labelledby="prereview-${prereview.id}-title">
                        <h3 id="prereview-${prereview.id}-title" class="visually-hidden">
                          ${translate(
                            locale,
                            'dataset-reviews-list',
                            'reviewTitle',
                          )({
                            dataset: html`<cite ${languageAttributesFor(prereview.dataset.language)}
                              >${prereview.dataset.title}</cite
                            >`,
                          })}
                        </h3>

                        <a href="${Routes.DatasetReview.href({ datasetReviewId: prereview.id })}">
                          ${
                            prereview.club
                              ? translate(
                                  locale,
                                  'dataset-reviews-list',
                                  'reviewTextInClub',
                                )({
                                  club: html`<b ${languageAttributesFor(prereview.club.language)}
                                    >${prereview.club.name}</b
                                  >`,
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

            <nav>
              <a href="${format(reviewsMatch.formatter, {})}" class="forward"
                >${translate(locale, 'home-page', 'reviewsLink')()}</a
              >
            </nav>
          </section>
        `,
      })}
      ${Array.match(recentReviewRequests, {
        onEmpty: () => '',
        onNonEmpty: requests => html`
          <section aria-labelledby="recent-review-requests-title">
            <header>
              <h2 id="recent-review-requests-title">${translate(locale, 'home-page', 'requestsTitle')()}</h2>
            </header>
            <ol class="cards" aria-labelledby="recent-review-requests-title" tabindex="0">
              ${requests.map((request, index) =>
                Match.valueTags(request, {
                  RecentPreprintReviewRequest: request => html`
                    <li>
                      <article aria-labelledby="request-${index}-title">
                        <h3 id="request-${index}-title" class="visually-hidden">
                          ${translate(
                            locale,
                            'requests-list',
                            'requestTitle',
                          )({
                            preprint: html`<cite ${languageAttributesFor(request.preprint.language)}
                              >${request.preprint.title}</cite
                            >`,
                          })}
                        </h3>

                        <a
                          href="${format(writeReviewMatch.formatter, {
                            id: request.preprint.id,
                          })}"
                        >
                          ${translate(
                            locale,
                            'requests-list',
                            'requestText',
                          )({
                            preprint: html`<cite ${languageAttributesFor(request.preprint.language)}
                              >${request.preprint.title}</cite
                            >`,
                          })}
                        </a>

                        ${
                          request.subfields.length > 0
                            ? html`
                                <ul class="categories">
                                  ${request.subfields.map(subfield => html`<li>${getSubfieldName(subfield, locale)}</li>`)}
                                </ul>
                              `
                            : ''
                        }

                        <dl>
                          <dt>${translate(locale, 'requests-list', 'requestPublished')()}</dt>
                          <dd>${renderDate(locale)(request.published)}</dd>
                          <dt>${translate(locale, 'requests-list', 'requestServer')()}</dt>
                          <dd>${Preprints.getServerName(request.preprint.id)}</dd>
                        </dl>
                      </article>
                    </li>
                  `,
                  RecentDatasetReviewRequest: request => html`
                    <li>
                      <article aria-labelledby="request-${index}-title">
                        <h3 id="request-${index}-title" class="visually-hidden">
                          ${translate(
                            locale,
                            'requests-list',
                            'requestTitle',
                          )({
                            preprint: html`<cite ${languageAttributesFor(request.dataset.language)}
                              >${request.dataset.title}</cite
                            >`,
                          })}
                        </h3>

                        <a href="${Routes.ReviewThisDataset.href({ datasetId: request.dataset.id })}">
                          ${translate(
                            locale,
                            'requests-list',
                            'requestText',
                          )({
                            preprint: html`<cite ${languageAttributesFor(request.dataset.language)}
                              >${request.dataset.title}</cite
                            >`,
                          })}
                        </a>

                        ${
                          request.subfields.length > 0
                            ? html`
                                <ul class="categories">
                                  ${request.subfields.map(subfield => html`<li>${getSubfieldName(subfield, locale)}</li>`)}
                                </ul>
                              `
                            : ''
                        }

                        <dl>
                          <dt>${translate(locale, 'requests-list', 'requestPublished')()}</dt>
                          <dd>${renderDate(locale)(request.published)}</dd>
                          <dt>${translate(locale, 'dataset-reviews-list', 'repository')()}</dt>
                          <dd>${Datasets.getRepositoryName(request.dataset.id)}</dd>
                        </dl>
                      </article>
                    </li>
                  `,
                }),
              )}
            </ol>

            <nav>
              <a href="${Routes.ReviewRequests.href({ page: 1 })}" class="forward"
                >${translate(locale, 'home-page', 'requestsLink')()}</a
              >
            </nav>
          </section>
        `,
      })}

      <section aria-labelledby="statistics-title">
        <header>
          <h2 id="statistics-title">${translate(locale, 'home-page', 'statisticsTitle')()}</h2>
        </header>

        <ul class="statistics">
          <li>
            <span
              >${translate(
                locale,
                'home-page',
                'statisticsReviews',
              )({
                number: statistics.prereviews,
                data: text => html`<data value="${statistics.prereviews}">${text}</data>`,
              })}</span
            >
          </li>
          <li>
            <span
              >${translate(
                locale,
                'home-page',
                'statisticsServers',
              )({
                number: statistics.servers,
                data: text => html`<data value="${statistics.servers}">${text}</data>`,
              })}</span
            >
          </li>
          <li>
            <span
              >${translate(
                locale,
                'home-page',
                'statisticsUsers',
              )({
                number: statistics.users,
                data: text => html`<data value="${statistics.users}">${text}</data>`,
              })}</span
            >
          </li>
        </ul>

        <nav>
          <a href="https://stats.prereview.org/" class="forward"
            >${translate(locale, 'home-page', 'statisticsLink')()}</a
          >
        </nav>
      </section>

      <section aria-labelledby="funders-title">
        <header>
          <h2 id="funders-title">${translate(locale, 'home-page', 'fundersTitle')()}</h2>
        </header>

        <ol class="logos">
          <li>
            <a href="https://sloan.org/grant-detail/8729">
              <img
                src="${assets['sloan.svg'].path}"
                width="${assets['sloan.svg'].width}"
                height="${assets['sloan.svg'].height}"
                loading="lazy"
                alt="Alfred P. Sloan Foundation"
              />
            </a>
          </li>
          <li>
            <a href="https://www.gatesfoundation.org/">
              <img
                src="${assets['gates.svg'].path}"
                width="${assets['gates.svg'].width}"
                height="${assets['gates.svg'].height}"
                loading="lazy"
                alt="Gates Foundation"
              />
            </a>
          </li>
          <li>
            <a href="https://chanzuckerberg.com/">
              <img
                src="${assets['czi.svg'].path}"
                width="${assets['czi.svg'].width}"
                height="${assets['czi.svg'].height}"
                loading="lazy"
                alt="Chan Zuckerberg Initiative"
              />
            </a>
          </li>
          <li>
            <a href="https://foundation.mozilla.org/">
              <img
                src="${assets['mozilla.svg'].path}"
                width="${assets['mozilla.svg'].width}"
                height="${assets['mozilla.svg'].height}"
                loading="lazy"
                alt="Mozilla Foundation"
              />
            </a>
          </li>
          <li>
            <a href="https://wellcome.org/grant-funding/schemes/open-research-fund">
              <img
                src="${assets['wellcome.svg'].path}"
                width="${assets['wellcome.svg'].width}"
                height="${assets['wellcome.svg'].height}"
                loading="lazy"
                alt="Wellcome Trust"
              />
            </a>
          </li>
        </ol>
      </section>
    `,
    image: {
      url: new URL(assets['prereview-og.png'].path, publicUrl.origin),
      width: assets['prereview-og.png'].width,
      height: assets['prereview-og.png'].height,
    },
    canonical: Routes.HomePage,
    current: 'home',
  })

const authorList = (datasetReview: Prereviews.RecentDatasetPrereview, locale: SupportedLocale) => {
  const list: Array.NonEmptyArray<Html | NonEmptyString> = Array.map(
    Array.make(datasetReview.author, ...datasetReview.otherAuthors),
    displayPersona,
  )

  if (datasetReview.anonymousAuthors > 0) {
    list.push(translate(locale, 'dataset-reviews-list', 'otherAuthors')({ number: datasetReview.anonymousAuthors }))
  }

  return formatList(locale)(list)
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
    Array.map(item => html`<b dir="auto">${item}</b>`.toString()),
    list => formatter.format(list),
    rawHtml,
  )
}
