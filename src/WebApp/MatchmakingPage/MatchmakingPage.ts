import { Array, flow, Option, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import { match, P } from 'ts-pattern'
import { getServerName, type Preprint } from '../../Domain/Preprints/index.ts'
import { html, plainText, rawHtml, type Html } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import * as Routes from '../../routes.ts'
import { renderDate } from '../../time.ts'
import { isDoi, toUrl, type Doi } from '../../types/Doi.ts'
import { Handle, ProfileId } from '../../types/index.ts'
import type { Name } from '../../types/Name.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { PlainDate } from '../../types/Temporal.ts'
import { PageResponse } from '../Response/index.ts'

export type MatchedWork = Preprint & {
  requested: PlainDate
}

function displayAuthor({ name, orcid }: { name: Name; orcid?: OrcidId }) {
  if (orcid !== undefined) {
    return html`<a
      href="${format(Routes.profileMatch.formatter, { profile: ProfileId.forOrcid(orcid) })}"
      class="orcid"
      dir="auto"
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

export const createMatchmakingPage = (input: Option.Option<Doi>, matchedWorks: ReadonlyArray<MatchedWork>) => {
  return PageResponse({
    title: plainText('Matchmaking'),
    main: html`
      <h1><span ${languageAttributesFor('en')}>Matchmaking</span></h1>

      <form method="post" action="${Routes.Matchmaking}" novalidate="">
        <div>
          <h2>
            <label id="doi-label" for="doi"><span ${languageAttributesFor('en')}>Enter your DOI</span></label>
          </h2>

          ${Option.match(input, {
            onNone: () => html`
              <p id="doi-tip" role="note">
                <span ${languageAttributesFor('en')}
                  >Use the DOI of any research object that interests you. We’ll recommend preprints from related
                  research areas for you to review. Authors and community members have asked for reviews of these
                  preprints on PREreview in the last 9 months.</span
                >
              </p>

              <details>
                <summary><span ${languageAttributesFor('en')}>What is a DOI?</span></summary>

                <div>
                  <p>
                    <span ${languageAttributesFor('en')}
                      >A <a href="https://www.doi.org/"><dfn>DOI</dfn></a> is a unique identifier that you can find on
                      many research objects. For example,
                      <q class="select-all" dir="auto" translate="no">10.1101/2022.10.06.511170</q> or
                      <q class="select-all" dir="auto" translate="no">https://doi.org/10.1101/2022.10.06.511170</q
                      >.</span
                    >
                  </p>
                </div>
              </details>
            `,
            onSome: () => '',
          })}

          <input
            id="doi"
            name="doi"
            type="text"
            size="60"
            dir="ltr"
            spellcheck="false"
            ${Option.match(input, { onNone: () => html`aria-describedby="doi-tip"`, onSome: () => '' })}
            value=${Option.getOrElse(input, () => '')}
          />
        </div>

        <button>
          <span ${languageAttributesFor('en')}
            >${Array.match(matchedWorks, { onNonEmpty: () => 'Update matches', onEmpty: () => 'Find matches' })}</span
          >
        </button>
      </form>

      ${Array.match(matchedWorks, {
        onNonEmpty: matchedWorks => html`
          <h2><span ${languageAttributesFor('en')}>Results</span></h2>

          <ol class="cards">
            ${Array.map(
              matchedWorks,
              (work, index) => html`
                <li>
                  <article aria-labelledby="match-${index}-title">
                    <header>
                      <h3 id="match-${index}-title" ${languageAttributesFor(work.title.language)}>
                        ${work.title.text}
                      </h3>
                      <div class="byline">
                        <span ${languageAttributesFor('en')}
                          ><span class="visually-hidden">Authored</span> by
                          ${pipe(work.authors, Array.map(displayAuthor), formatList('en'))}
                        </span>
                      </div>
                      <dl>
                        <div>
                          <dt><span ${languageAttributesFor('en')}>Requested</span></dt>
                          <dd>${renderDate('en')(work.requested)}</dd>
                        </div>
                        <div>
                          <dt><span ${languageAttributesFor('en')}>Posted</span></dt>
                          <dd>${renderDate('en')(work.posted)}</dd>
                        </div>
                        <div>
                          <dt><span ${languageAttributesFor('en')}>Server</span></dt>
                          <dd>${getServerName(work.id)}</dd>
                        </div>
                        ${match(work.id)
                          .with(
                            { _tag: 'KtisisPreprintId' },
                            id => html`
                              <div>
                                <dt translate="no">Handle</dt>
                                <dd>
                                  <a href="${Handle.toUrl(id.value).href}" class="handle" dir="auto" translate="no"
                                    >${id.value}</a
                                  >
                                </dd>
                              </div>
                            `,
                          )
                          .with(
                            { _tag: 'PhilsciPreprintId' },
                            id => html`
                              <div>
                                <dt><span ${languageAttributesFor('en')}>Item ID</span></dt>
                                <dd>${id.value}</dd>
                              </div>
                            `,
                          )
                          .with(
                            { value: P.when(isDoi) },
                            id => html`
                              <div>
                                <dt translate="no">DOI</dt>
                                <dd>
                                  <a href="${toUrl(id.value).href}" class="doi" dir="auto" translate="no"
                                    >${id.value}</a
                                  >
                                </dd>
                              </div>
                            `,
                          )
                          .exhaustive()}
                      </dl>
                    </header>
                    ${
                      work.abstract
                        ? html`
                            <details class="abstract">
                              <summary>
                                <span class="show-more" ${languageAttributesFor('en')}
                                  >Show more<span class="visually-hidden"> of the abstract</span></span
                                >
                                <span class="show-less" ${languageAttributesFor('en')}
                                  >Show less<span class="visually-hidden"> of the abstract</span></span
                                >
                              </summary>

                              <div ${languageAttributesFor(work.abstract.language)}>${work.abstract.text}</div>
                            </details>
                          `
                        : ''
                    }
                  </article>
                </li>
              `,
            )}
          </ol>
        `,
        onEmpty: () => '',
      })}
    `,
    canonical: Routes.Matchmaking,
  })
}
