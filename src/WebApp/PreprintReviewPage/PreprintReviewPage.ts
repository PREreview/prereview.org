import { Array, flow, identity, Match, Option, pipe, Struct, UndefinedOr } from 'effect'
import { format } from 'fp-ts-routing'
import type { PublishedCommentWithAuthor } from '../../Domain/Comments/index.ts'
import type { PublishedPreprintReview } from '../../Domain/PreprintReviews/index.ts'
import { matchPersona } from '../../Domain/Prereviewers/index.ts'
import { fixHeadingLevels, type Html, html, plainText, rawHtml } from '../../html.ts'
import { languageAttributesFor } from '../../Locales.ts'
import {
  DefaultLocale,
  getLocaleForLanguage,
  isUserSelectableLanguage,
  type SupportedLocale,
  translate,
} from '../../locales/index.ts'
import * as Routes from '../../routes.ts'
import { profileMatch } from '../../routes.ts'
import { renderDate } from '../../time.ts'
import { toUrl } from '../../types/Doi.ts'
import { ProfileId, Temporal } from '../../types/index.ts'
import type { NonEmptyString } from '../../types/NonEmptyString.ts'
import type { Uuid } from '../../types/Uuid.ts'
import { PageResponse } from '../Response/index.ts'

export const createPreprintReviewPage = ({
  id,
  locale,
  review,
  comments,
}: {
  id: Uuid | number
  locale: SupportedLocale
  review: PublishedPreprintReview
  comments: ReadonlyArray<PublishedCommentWithAuthor>
}) => {
  const t = translate(locale, 'review-page')
  const structured = review.content._tag === 'Structured'
  const published =
    review.published instanceof Temporal.Instant
      ? review.published.toZonedDateTimeISO('UTC').toPlainDate()
      : review.published

  return PageResponse({
    title: plainText(
      Match.valueTags(review.preprint, {
        AvailablePreprint: preprint =>
          t(structured ? 'structuredReviewTitle' : 'reviewTitle')({ preprint: preprint.title }),
        NoLongerAvailablePreprint: () => titleForAPreprintThatIsNoLongerAvailable(structured),
        WithdrawnPreprint: preprint =>
          UndefinedOr.match(preprint.title, {
            onUndefined: () => titleForAWithdrawnPreprint(structured),
            onDefined: title => t(structured ? 'structuredReviewTitle' : 'reviewTitle')({ preprint: title.text }),
          }),
      }),
    ),
    description: plainText(
      review.club
        ? t('clubReviewAuthors')({
            authors: pipe(
              review.authors.named,
              Array.map(displayPersona),
              Array.appendAll(
                review.authors.anonymous > 0 ? [t('otherAuthors')({ otherAuthors: review.authors.anonymous })] : [],
              ),
              formatList(locale),
            ),
            club: review.club.name,
            hide: identity,
          })
        : t('reviewAuthors')({
            authors: pipe(
              review.authors.named,
              Array.map(displayPersona),
              Array.appendAll(
                review.authors.anonymous > 0 ? [t('otherAuthors')({ otherAuthors: review.authors.anonymous })] : [],
              ),
              formatList(locale),
            ),
            hide: identity,
          }),
    ),
    nav: html`
      <a href="${Routes.PreprintReviews.href({ id: review.preprint.id })}" class="back">${t('otherReviewsLink')()}</a>
      ${Match.valueTags(review.preprint, {
        AvailablePreprint: preprint =>
          html`<a href="${preprint.url.href}" class="forward">${t('readPreprintLink')()}</a>`,
        NoLongerAvailablePreprint: () => '',
        WithdrawnPreprint: () => '',
      })}
    `,
    main: html`
      <header>
        ${review.requested ? html`<span class="tag">${t('requestedPrereview')()}</span>` : ''}
        ${review.live ? html`<span class="tag">${t('liveReview')()}</span>` : ''}
        ${
          review.license === 'CC0-1.0'
            ? html`<span class="tag tag-ai"><span ${languageAttributesFor('en')}>AI-Supported Review</span></span>`
            : ''
        }

        <h1>
          ${Match.valueTags(review.preprint, {
            AvailablePreprint: preprint =>
              t(structured ? 'structuredReviewTitle' : 'reviewTitle')({
                preprint: html`<cite ${languageAttributesFor(preprint.language)}>${preprint.title}</cite>`,
              }),
            NoLongerAvailablePreprint: () =>
              html`<span ${languageAttributesFor('en')}>${titleForAPreprintThatIsNoLongerAvailable(structured)}</span>`,
            WithdrawnPreprint: preprint =>
              UndefinedOr.match(preprint.title, {
                onUndefined: () =>
                  html`<span ${languageAttributesFor('en')}>${titleForAWithdrawnPreprint(structured)}</span>`,
                onDefined: title =>
                  t(structured ? 'structuredReviewTitle' : 'reviewTitle')({
                    preprint: html`<cite ${languageAttributesFor(title.language)}>${title.text}</cite>`,
                  }),
              }),
          })}
        </h1>

        <div class="byline">
          ${
            review.club
              ? t('clubReviewAuthors')({
                  authors: pipe(
                    review.authors.named,
                    Array.map(displayPersona),
                    Array.appendAll(
                      review.authors.anonymous > 0
                        ? [t('otherAuthors')({ otherAuthors: review.authors.anonymous })]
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
              : t('reviewAuthors')({
                  authors: pipe(
                    review.authors.named,
                    Array.map(displayPersona),
                    Array.appendAll(
                      review.authors.anonymous > 0
                        ? [t('otherAuthors')({ otherAuthors: review.authors.anonymous })]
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
            <dt>${t('published')()}</dt>
            <dd>${renderDate(locale)(published)}</dd>
          </div>
          <div>
            <dt translate="no">DOI</dt>
            <dd><a href="${toUrl(review.doi).href}" class="doi" dir="auto" translate="no">${review.doi}</a></dd>
          </div>
          <div>
            <dt>${t('license')()}</dt>
            <dd>
              ${Match.value(review.license).pipe(
                Match.literalsExhaustive({
                  'CC0-1.0': () => html`
                    <a href="https://creativecommons.org/publicdomain/zero/1.0/">
                      <dfn>
                        <abbr title="${t('licenseCcZero10')()}"><bdi translate="no">CC0 1.0</bdi></abbr>
                      </dfn>
                    </a>
                  `,
                  'CC-BY-4.0': () => html`
                    <a href="https://creativecommons.org/licenses/by/4.0/">
                      <dfn>
                        <abbr title="${t('licenseCcBy40')()}"><bdi translate="no">CC BY 4.0</bdi></abbr>
                      </dfn>
                    </a>
                  `,
                }),
              )}
            </dd>
          </div>
        </dl>
      </header>

      ${Match.valueTags(review.preprint, {
        AvailablePreprint: () => '',
        NoLongerAvailablePreprint: () => '',
        WithdrawnPreprint: () => html`
          <div class="inset" ${languageAttributesFor('en')}>
            <p>The preprint has been withdrawn.</p>
          </div>
        `,
      })}

      <div ${review.language ? languageAttributesFor(review.language) : ''}>
        ${fixHeadingLevels(1, renderText(review))}
      </div>

      ${
        review.addendum
          ? html`
              <h2>${t('addendumTitle')()}</h2>

              ${fixHeadingLevels(2, review.addendum)}
            `
          : ''
      }

      <article aria-labelledby="comments-title">
        <h2 id="comments-title">${t('commentsTitle')()}</h2>

        <a href="${Routes.WriteComment.href({ id })}" class="button">${t('writeCommentButton')()}</a>

        ${Array.match(comments, {
          onEmpty: () => html`<p>${t('noComments')()}</p>`,
          onNonEmpty: comments =>
            html`<ol class="cards">
              ${pipe(
                comments,
                Array.map(
                  item => html`
                    <li>
                      <article aria-labelledby="comment-${item.id}-title">
                        <header>
                          <h3 class="visually-hidden" id="comment-${item.id}-title">
                            ${t('commentItemTitle')({
                              author: matchPersona(item.author, {
                                onPublic: Struct.get('displayName'),
                                onPseudonym: Struct.get('pseudonym'),
                              }),
                              authors: 1,
                            })}
                          </h3>

                          <div class="byline">
                            ${t('commentItemAuthors')({
                              authors: pipe(Array.of(item.author), Array.map(displayPersona), formatList(locale)),
                              hide: text => html`<span class="visually-hidden">${text}</span>`,
                            })}
                          </div>

                          <dl>
                            <div>
                              <dt>${t('published')()}</dt>
                              <dd>${renderDate(locale)(item.publishedAt.toZonedDateTimeISO('UTC').toPlainDate())}</dd>
                            </div>
                            <div>
                              <dt translate="no">DOI</dt>
                              <dd>
                                <a href="${toUrl(item.doi).href}" class="doi" dir="auto" translate="no">${item.doi}</a>
                              </dd>
                            </div>
                            <div>
                              <dt>${t('license')()}</dt>
                              <dd>
                                ${Match.value(item.license).pipe(
                                  Match.literalsExhaustive({
                                    'CC-BY-4.0': () => html`
                                      <a href="https://creativecommons.org/licenses/by/4.0/">
                                        <dfn>
                                          <abbr title="${t('licenseCcBy40')()}"
                                            ><bdi translate="no">CC BY 4.0</bdi></abbr
                                          >
                                        </dfn>
                                      </a>
                                    `,
                                  }),
                                )}
                              </dd>
                            </div>
                          </dl>
                        </header>

                        <div>
                          ${fixHeadingLevels(
                            3,
                            html`
                              <div ${languageAttributesFor(item.language)}>${item.comment}</div>

                              <h2>${t('write-comment-flow', 'competingInterestsHeading')()}</h2>

                              ${Option.match(item.competingInterests, {
                                onNone: () => html`<p>${t('write-comment-flow', 'noCompetingInterests')()}</p>`,
                                onSome: competingInterests =>
                                  html`<p ${languageAttributesFor(item.language)}>${competingInterests}</p>`,
                              })}
                            `,
                          )}
                        </div>
                      </article>
                    </li>
                  `,
                ),
              )}
            </ol>`,
        })}
      </article>
    `,
    skipToLabel: 'prereview',
    canonical: Routes.Review.href({ id }),
  })
}

const displayPersona = matchPersona({
  onPublic: persona =>
    html`<a
      href="${format(profileMatch.formatter, { profile: ProfileId.forOrcid(persona.orcidId) })}"
      class="orcid"
      dir="auto"
      >${persona.displayName}</a
    >`,
  onPseudonym: persona =>
    html`<a href="${format(profileMatch.formatter, { profile: ProfileId.forPseudonym(persona.pseudonym) })}" dir="auto"
      >${persona.pseudonym}</a
    >`,
})

const renderText = (review: PublishedPreprintReview) => {
  const locale =
    review.language !== undefined && isUserSelectableLanguage(review.language)
      ? getLocaleForLanguage(review.language)
      : DefaultLocale

  return html`${Match.valueTags(review.content, {
    Full: ({ text }) => text,
    Structured: ({ questions }) => renderStructuredQuestions(questions, locale),
  })}${renderCompetingInterests(review, locale)}${renderUseOfAi(review, locale)}`
}

type StructuredQuestions = Extract<PublishedPreprintReview['content'], { _tag: 'Structured' }>['questions']

const hasOtherAuthors = (review: PublishedPreprintReview) => review.authors.named.length + review.authors.anonymous > 1

const renderCompetingInterests = (review: PublishedPreprintReview, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return Match.valueTags(review.competingInterests, {
    Yes: ({ comment }) => html`
      <h2>${t('competingInterests')()}</h2>
      <p>${comment}</p>
    `,
    No: () => html`
      <h2>${t('competingInterests')()}</h2>
      <p>${hasOtherAuthors(review) ? t('competingInterestsAuthorsNo')() : t('competingInterestsNo')()}</p>
    `,
    NotAnswered: () => '',
  })
}

const renderUseOfAi = (review: PublishedPreprintReview, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return Match.valueTags(review.useOfAi, {
    Yes: ({ comment }) => html`
      <h2>${t('useOfAi')()}</h2>
      <p>${hasOtherAuthors(review) ? t('aiIdeasAuthorsStatement')() : t('aiIdeasStatement')()}</p>
      ${Option.match(comment, { onNone: () => '', onSome: comment => html`<p>${comment}</p>` })}
    `,
    No: () => html`
      <h2>${t('useOfAi')()}</h2>
      <p>${hasOtherAuthors(review) ? t('noAiIdeasAuthorsStatement')() : t('noAiIdeasStatement')()}</p>
    `,
    NotAnswered: () => '',
  })
}

const renderStructuredQuestions = (questions: StructuredQuestions, locale: SupportedLocale) => {
  const t = translate(locale, 'write-review')

  return html`<dl>
    ${renderQuestion(
      t('doesIntroductionExplain')(),
      { yes: t('yes'), partly: t('partly'), no: t('no'), skip: t('iDoNotKnow') }[
        questions.introductionMatches.answer
      ](),
      questions.introductionMatches.comment,
    )}
    ${renderQuestion(
      t('methodsWellSuited')(),
      {
        'highly-inappropriate': t('methodsHighlyInappropriate'),
        'somewhat-inappropriate': t('methodsSomewhatInappropriate'),
        neither: t('methodsNeitherAppropriateNorInappropriate'),
        'somewhat-appropriate': t('methodsSomewhatAppropriate'),
        'highly-appropriate': t('methodsHighlyAppropriate'),
        skip: t('iDoNotKnow'),
      }[questions.methodsAppropriate.answer](),
      questions.methodsAppropriate.comment,
    )}
    ${renderQuestion(
      t('conclusionsSupported')(),
      {
        'highly-unsupported': t('conclusionsHighlyUnsupported'),
        'somewhat-unsupported': t('conclusionsSomewhatUnsupported'),
        neither: t('conclusionsNeitherSupportedNorUnsupported'),
        'somewhat-supported': t('conclusionsSomewhatSupported'),
        'highly-supported': t('conclusionsHighlySupported'),
        skip: t('iDoNotKnow'),
      }[questions.conclusionsSupported.answer](),
      questions.conclusionsSupported.comment,
    )}
    ${renderQuestion(
      t('dataPresentationWellSuited')(),
      {
        'highly-inappropriate-or-unclear': t('highlyInappropriate'),
        'somewhat-inappropriate-or-unclear': t('somewhatInappropriate'),
        neither: t('neitherAppropriateOrClear'),
        'somewhat-appropriate-and-clear': t('somewhatAppropriate'),
        'highly-appropriate-and-clear': t('highlyAppropriateAndClear'),
        skip: t('iDoNotKnow'),
      }[questions.dataPresentation.answer](),
      questions.dataPresentation.comment,
    )}
    ${renderQuestion(
      t('clearDiscussion')(),
      {
        'very-unclearly': t('veryUnclearly'),
        'somewhat-unclearly': t('somewhatUnclearly'),
        neither: t('neitherClearlyNorUnclearly'),
        'somewhat-clearly': t('somewhatClearly'),
        'very-clearly': t('veryClearly'),
        skip: t('iDoNotKnow'),
      }[questions.findingsNextSteps.answer](),
      questions.findingsNextSteps.comment,
    )}
    ${renderQuestion(
      t('advanceKnowledge')(),
      {
        'not-at-all': t('advanceKnowledgeNotAtAllLikely'),
        not: t('advanceKnowledgeNotLikely'),
        moderately: t('advanceKnowledgeModeratelyLikely'),
        somewhat: t('advanceKnowledgeSomewhatLikely'),
        highly: t('advanceKnowledgeHighlyLikely'),
        skip: t('iDoNotKnow'),
      }[questions.advancingKnowledge.answer](),
      questions.advancingKnowledge.comment,
    )}
    ${renderQuestion(
      t('benefitFromEditing')(),
      { no: t('no'), yes: t('yes') }[questions.languageEditing.answer](),
      questions.languageEditing.comment,
    )}
    ${renderQuestion(
      t('wouldRecommend')(),
      {
        no: t('wouldRecommendNo'),
        'yes-but': t('wouldRecommendYesImproved'),
        yes: t('wouldRecommendYes'),
      }[questions.wouldRecommend.answer](),
      questions.wouldRecommend.comment,
    )}
    ${renderQuestion(
      t('readyForAttention')(),
      {
        'no-need-major-revision': t('readyForAttentionNo'),
        'yes-needs-minor-changes': t('readyForAttentionMinorChanges'),
        'yes-as-is': t('readyForAttentionYes'),
      }[questions.readyForAttention.answer](),
      questions.readyForAttention.comment,
    )}
  </dl>`
}

const renderQuestion = (question: Html, answer: Html, comment: Option.Option<NonEmptyString>) => html`
  <div>
    <dt>${question}</dt>
    <dd>${answer}</dd>
    ${Option.match(comment, { onNone: () => '', onSome: comment => html`<dd>${comment}</dd>` })}
  </div>
`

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

const titleForAWithdrawnPreprint = (structured: boolean) =>
  structured ? 'Structured PREreview of a withdrawn preprint' : 'PREreview of a withdrawn preprint'

const titleForAPreprintThatIsNoLongerAvailable = (structured: boolean) =>
  structured
    ? 'Structured PREreview of a preprint that’s no longer available'
    : 'PREreview of a preprint that’s no longer available'
