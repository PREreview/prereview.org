import { Array, flow, Match, Option, pipe, UndefinedOr } from 'effect'
import { format } from 'fp-ts-routing'
import type { PublishedPreprintReview } from '../../../Domain/PreprintReviews/index.ts'
import * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import { fixHeadingLevels, html, plainText, rawHtml, type Html } from '../../../html.ts'
import { languageAttributesFor } from '../../../Locales.ts'
import {
  DefaultLocale,
  getLocaleForLanguage,
  isUserSelectableLanguage,
  translate,
  type SupportedLocale,
} from '../../../locales/index.ts'
import * as Routes from '../../../routes.ts'
import * as StatusCodes from '../../../StatusCodes.ts'
import { renderDate } from '../../../time.ts'
import { ProfileId, Temporal } from '../../../types/index.ts'
import type { NonEmptyString } from '../../../types/NonEmptyString.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { PageResponse } from '../../Response/index.ts'

export const renderPreprintReviewStartNowPage = ({
  locale,
  isLoggedIn,
  invitationId,
  review,
}: {
  locale: SupportedLocale
  isLoggedIn: boolean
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
    title: plainText(t('beListed')()),
    main: html`
      <h1>${t('beListed')()}</h1>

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

        <div ${review.language ? languageAttributesFor(review.language) : ''}>
          ${fixHeadingLevels(1, renderText(review))}
        </div>

        ${
          review.addendum
            ? html`
                <h2>${t('review-page', 'addendumTitle')()}</h2>

                ${fixHeadingLevels(2, review.addendum)}
              `
            : ''
        }
      </article>

      <p>${t('invitedToAppear')()}</p>

      ${
        isLoggedIn
          ? ''
          : html`
              <h2>${t('beforeYouStart')()}</h2>

              <p>${t('weWillAskYouToLogInWithYourOrcid')()}</p>

              <details>
                <summary>${t('whatIsAnOrcid')()}</summary>

                <div>
                  <p>
                    ${t('orcidExplainer')({
                      link: text => html`<a href="https://orcid.org/"><dfn>${text}</dfn></a>`,
                    })}
                  </p>
                </div>
              </details>
            `
      }

      <a href="${Routes.AuthorInviteAcceptInvite.href({ invitationId })}" role="button" draggable="false"
        >${t('forms', 'startButton')()}</a
      >
    `,
    canonical: Routes.AuthorInviteStartNow.href({ invitationId }),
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
