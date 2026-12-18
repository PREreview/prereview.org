import { Match, Option, pipe } from 'effect'
import type * as DatasetReviews from '../../../Domain/DatasetReviews/index.ts'
import type * as Datasets from '../../../Domain/Datasets/index.ts'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import type { Zenodo } from '../../../ExternalApis/index.ts'
import { html, plainText } from '../../../html.ts'
import { DefaultLocale, translate } from '../../../locales/index.ts'

export type DatasetReview = Omit<DatasetReviews.DataForZenodoRecord, 'author' | 'otherAuthors' | 'dataset'> & {
  readonly author: Prereviewers.Persona
  readonly otherAuthors: ReadonlyArray<Prereviewers.Persona>
  readonly anonymousAuthors: number
  readonly dataset: Datasets.DatasetTitle
  readonly url: URL
}

export const DatasetReviewToDepositMetadata = (review: DatasetReview): Zenodo.DepositMetadata => {
  const t = translate(DefaultLocale, 'dataset-review-page')

  return {
    creators: [
      Match.valueTags(review.author, {
        PublicPersona: author => ({ name: author.displayName, orcid: author.orcidId }),
        PseudonymPersona: author => ({ name: author.pseudonym }),
      }),
      ...review.otherAuthors.map(author =>
        Match.valueTags(author, {
          PublicPersona: author => ({ name: author.displayName, orcid: author.orcidId }),
          PseudonymPersona: author => ({ name: author.pseudonym }),
        }),
      ),
      ...(review.anonymousAuthors > 0
        ? [{ name: `${review.anonymousAuthors} other author${review.anonymousAuthors > 1 ? 's' : ''}` }]
        : []),
    ],
    description: html`
      <dl>
        ${Option.match(review.qualityRating, {
          onNone: () => '',
          onSome: ({ rating, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'rateQuality')()}</dt>
            <dd>
              ${pipe(
                Match.value(rating),
                Match.when('excellent', () => t('review-a-dataset-flow', 'excellent')()),
                Match.when('fair', () => t('review-a-dataset-flow', 'fair')()),
                Match.when('poor', () => t('review-a-dataset-flow', 'poor')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        <dt>${t('review-a-dataset-flow', 'followFairAndCare')()}</dt>
        <dd>
          ${pipe(
            Match.value(review.answerToIfTheDatasetFollowsFairAndCarePrinciples.answer),
            Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
            Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
            Match.when('no', () => t('review-a-dataset-flow', 'no')()),
            Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
            Match.exhaustive,
          )}
        </dd>
        ${Option.match(review.answerToIfTheDatasetFollowsFairAndCarePrinciples.detail, {
          onNone: () => '',
          onSome: detail => html`<dd>${detail}</dd>`,
        })}
        ${Option.match(review.answerToIfTheDatasetHasEnoughMetadata, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'enoughMetadata')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetHasTrackedChanges, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'trackChanges')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetHasDataCensoredOrDeleted, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'signsOfAlteration')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetIsAppropriateForThisKindOfResearch, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'suitedForPurpose')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetSupportsRelatedConclusions, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'supportsConclusion')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetIsDetailedEnough, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'granularEnough')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetIsErrorFree, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'relativelyErrorFree')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('partly', () => t('review-a-dataset-flow', 'partly')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetMattersToItsAudience, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'howConsequential')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('very-consequential', () => t('review-a-dataset-flow', 'veryConsequential')()),
                Match.when('somewhat-consequential', () => t('review-a-dataset-flow', 'somewhatConsequential')()),
                Match.when('not-consequential', () => t('review-a-dataset-flow', 'notConsequential')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetIsReadyToBeShared, {
          onNone: () => '',
          onSome: ({ answer, detail }) => html`
            <dt>${t('review-a-dataset-flow', 'readyToBeShared')()}</dt>
            <dd>
              ${pipe(
                Match.value(answer),
                Match.when('yes', () => t('review-a-dataset-flow', 'yes')()),
                Match.when('no', () => t('review-a-dataset-flow', 'no')()),
                Match.when('unsure', () => t('review-a-dataset-flow', 'doNotKnow')()),
                Match.exhaustive,
              )}
            </dd>
            ${Option.match(detail, {
              onNone: () => '',
              onSome: detail => html`<dd>${detail}</dd>`,
            })}
          `,
        })}
        ${Option.match(review.answerToIfTheDatasetIsMissingAnything, {
          onNone: () => '',
          onSome: answerToIfTheDatasetIsMissingAnything => html`
            <dt>${t('review-a-dataset-flow', 'anythingMissing')()}</dt>
            <dd>${answerToIfTheDatasetIsMissingAnything}</dd>
          `,
        })}
      </dl>

      <h2>${t('competingInterests')()}</h2>

      <p>
        ${Option.getOrElse(review.competingInterests, () =>
          review.anonymousAuthors + review.otherAuthors.length > 0
            ? 'The authors declare that they have no competing interests.'
            : t('noCompetingInterestsStatement')(),
        )}
      </p>
      ${Option.match(review.generativeAiIdeas, {
        onNone: () => '',
        onSome: generativeAiIdeas => {
          const hasOtherAuthors = review.anonymousAuthors + review.otherAuthors.length > 0

          return html`
            <h2>${t('review-a-dataset-flow', 'useOfAi')()}</h2>

            ${Match.value(generativeAiIdeas).pipe(
              Match.when(
                { answer: 'yes' },
                ({ detail }) => html`
                  <p>
                    ${
                      hasOtherAuthors
                        ? 'The authors declare that they used generative AI to come up with new ideas for their review.'
                        : 'The author declares that they used generative AI to come up with new ideas for their review.'
                    }
                  </p>
                  ${Option.match(detail, {
                    onNone: () => '',
                    onSome: detail => html`<p>${detail}</p>`,
                  })}
                `,
              ),
              Match.when(
                { answer: 'no' },
                () => html`
                  <p>
                    ${
                      hasOtherAuthors
                        ? 'The authors declare that they did not use generative AI to come up with new ideas for their review.'
                        : 'The author declares that they did not use generative AI to come up with new ideas for their review.'
                    }
                  </p>
                `,
              ),
              Match.exhaustive,
            )}
          `
        },
      })}
    `,
    title: plainText(t('structuredReviewTitle')({ dataset: plainText`“${review.dataset.title}”` })),
    communities: [{ identifier: 'prereview-reviews' }],
    license: Match.value(review.license).pipe(
      Match.when('CC-BY-4.0', () => 'cc-by-4.0' as const),
      Match.when('CC0-1.0', () => 'cc-zero' as const),
      Match.exhaustive,
    ),
    relatedIdentifiers: [
      {
        identifier: review.dataset.id.value,
        relation: 'reviews',
        resourceType: 'dataset',
        scheme: 'doi',
      },
      {
        identifier: review.url,
        relation: 'isIdenticalTo',
        resourceType: 'publication-peerreview',
        scheme: 'url',
      },
    ],
    uploadType: 'publication',
    publicationType: 'peerreview',
  }
}
