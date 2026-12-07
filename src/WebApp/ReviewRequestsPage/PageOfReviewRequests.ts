import { Match } from 'effect'
import { format } from 'fp-ts-routing'
import * as Datasets from '../../Domain/Datasets/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import type * as ReviewRequests from '../../Domain/ReviewRequests/index.ts'
import { html } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import { type SupportedLocale, translate } from '../../locales/index.ts'
import * as Routes from '../../routes.ts'
import { writeReviewMatch } from '../../routes.ts'
import { renderDate } from '../../time.ts'
import { getSubfieldName } from '../../types/subfield.ts'
import { PageResponse } from '../Response/index.ts'
import { form, title } from './Page.ts'
import type { Server } from './Servers.ts'

export const PageOfReviewRequests = ({
  currentPage,
  totalPages,
  language,
  locale,
  field,
  server,
  reviewRequests,
}: ReviewRequests.PageOfReviewRequests & { locale: SupportedLocale; server?: Server }) => {
  const t = translate(locale, 'review-requests-page')

  return PageResponse({
    title: title({ currentPage, field, language, locale, server }),
    extraSkipLink: [html`${t('skipResults')()}`, '#results'],
    main: html`
      <h1>${t('title')()}</h1>

      ${form({ field, language, locale, server })}

      <ol class="cards" id="results">
        ${reviewRequests.map((request, index) =>
          Match.valueTags(request, {
            PublishedPreprintReviewRequest: request => html`
              <li>
                <article aria-labelledby="request-${index}-title">
                  <h2 id="request-${index}-title" class="visually-hidden">
                    ${t(
                      'requests-list',
                      'requestTitle',
                    )({
                      preprint: html`<cite ${languageAttributesFor(request.preprint.language)}
                        >${request.preprint.title}</cite
                      >`,
                    })}
                  </h2>

                  <a
                    href="${format(writeReviewMatch.formatter, {
                      id: request.preprint.id,
                    })}"
                    >${t(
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
                    <dt>${t('requests-list', 'requestPublished')()}</dt>
                    <dd>${renderDate(locale)(request.published)}</dd>
                    <dt>${t('requests-list', 'requestServer')()}</dt>
                    <dd>${Preprints.getServerName(request.preprint.id)}</dd>
                  </dl>
                </article>
              </li>
            `,
            PublishedDatasetReviewRequest: request => html`
              <li>
                <article aria-labelledby="request-${index}-title">
                  <h2 id="request-${index}-title" class="visually-hidden">
                    ${t(
                      'requests-list',
                      'requestTitle',
                    )({
                      preprint: html`<cite ${languageAttributesFor(request.dataset.language)}
                        >${request.dataset.title}</cite
                      >`,
                    })}
                  </h2>

                  <a href="${Routes.ReviewThisDataset.href({ datasetId: request.dataset.id })}"
                    >${t(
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
                    <dt>${t('requests-list', 'requestPublished')()}</dt>
                    <dd>${renderDate(locale)(request.published)}</dd>
                    <dt>${t('dataset-reviews-list', 'repository')()}</dt>
                    <dd>${Datasets.getRepositoryName(request.dataset.id)}</dd>
                  </dl>
                </article>
              </li>
            `,
          }),
        )}
      </ol>

      <nav class="pager">
        ${
          currentPage > 1
            ? html`<a
                href="${Routes.ReviewRequests.href({ page: currentPage - 1, field, language, server })}"
                rel="prev"
                >${t('pagerNewer')()}</a
              >`
            : ''
        }
        ${
          currentPage < totalPages
            ? html`<a
                href="${Routes.ReviewRequests.href({ page: currentPage + 1, field, language, server })}"
                rel="next"
                >${t('pagerOlder')()}</a
              >`
            : ''
        }
      </nav>
    `,
    canonical: Routes.ReviewRequests.href({ page: currentPage, field, language, server }),
    current: 'review-requests',
  })
}
