import { Option } from 'effect'
import {
  AvailablePreprint,
  PublishedPreprintReview,
  WithdrawnPreprint,
} from '../../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId, PsyarxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { PublicPersona } from '../../../src/Domain/Prereviewers/index.ts'
import { html } from '../../../src/html.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { Name } from '../../../src/types/Name.ts'
import { NonEmptyString } from '../../../src/types/NonEmptyString.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { Uuid } from '../../../src/types/Uuid.ts'
import * as _ from '../../../src/WebApp/AuthorInviteFlow/StartNowPage/PreprintReviewStartNowPage.ts'
import { expect, test } from '../../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.renderPreprintReviewStartNowPage({
    invitationId,
    review,
    locale: DefaultLocale,
    isLoggedIn: false,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when logged in', async ({ showPage }) => {
  const response = _.renderPreprintReviewStartNowPage({
    invitationId,
    review: new PublishedPreprintReview({ ...review, authors: { ...review.authors, anonymous: 0 } }),
    locale: DefaultLocale,
    isLoggedIn: true,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when the preprint has been withdrawn', async ({ showPage }) => {
  const response = _.renderPreprintReviewStartNowPage({
    invitationId,
    review: new PublishedPreprintReview({
      ...review,
      authors: {
        named: [
          new PublicPersona({ name: Option.some(Name('Jingfang Hao')), orcidId: OrcidId('0000-0003-4436-3420') }),
          new PublicPersona({ name: Option.some(Name('Pierrick Bru')), orcidId: OrcidId('0000-0001-5854-0905') }),
        ],
        anonymous: 0,
      },
      preprint: new WithdrawnPreprint({
        id: new PsyarxivPreprintId({ value: Doi('10.31234/osf.io/ghfzw_v1') }),
      }),
    }),
    locale: DefaultLocale,
    isLoggedIn: false,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with a structured review', async ({ showPage }) => {
  const response = _.renderPreprintReviewStartNowPage({
    invitationId,
    review: new PublishedPreprintReview({
      ...review,
      addendum: html`<p>Sed ut perspiciatis unde omnis iste natus error sit voluptatem.</p>`,
      competingInterests: {
        _tag: 'Yes',
        comment: NonEmptyString('Ut enim ad minim veniam, quis nostrud exercitation.'),
      },
      content: {
        _tag: 'Structured',
        questions: {
          introductionMatches: { answer: 'yes', comment: Option.some(NonEmptyString('Duis aute irure dolor.')) },
          methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
          conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
          dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
          findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
          advancingKnowledge: { answer: 'highly', comment: Option.none() },
          languageEditing: { answer: 'no', comment: Option.none() },
          wouldRecommend: { answer: 'yes', comment: Option.none() },
          readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
        },
      },
      useOfAi: { _tag: 'Yes', comment: Option.some(NonEmptyString('Excepteur sint occaecat cupidatat.')) },
    }),
    locale: DefaultLocale,
    isLoggedIn: false,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const invitationId = Uuid('ee9dd955-7b3b-4ad2-8a61-25dd42cb70f0')

const review = new PublishedPreprintReview({
  authors: {
    named: [
      new PublicPersona({ name: Option.some(Name('Jingfang Hao')), orcidId: OrcidId('0000-0003-4436-3420') }),
      new PublicPersona({ name: Option.some(Name('Pierrick Bru')), orcidId: OrcidId('0000-0001-5854-0905') }),
      new PublicPersona({ name: Option.some(Name('Alizée Malnoë')), orcidId: OrcidId('0000-0002-8777-3174') }),
      new PublicPersona({ name: Option.some(Name('Aurélie Crepin')), orcidId: OrcidId('0000-0002-4754-6823') }),
      new PublicPersona({ name: Option.some(Name('Jack Forsman')), orcidId: OrcidId('0000-0002-5111-8901') }),
      new PublicPersona({ name: Option.some(Name('Domenica Farci')), orcidId: OrcidId('0000-0002-3691-2699') }),
    ],
    anonymous: 2,
  },
  doi: Doi('10.5072/zenodo.1061864'),
  id: 1061864,
  license: 'CC-BY-4.0',
  live: false,
  competingInterests: { _tag: 'NotAnswered' },
  content: { _tag: 'Full', text: html`<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>` },
  preprint: new AvailablePreprint({
    id: new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
    title: html`The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>`,
    language: 'en',
    url: new URL('https://biorxiv.org/lookup/doi/10.1101/2022.01.13.476201'),
  }),
  published: Temporal.PlainDate.from('2022-07-05'),
  requested: false,
  topics: [],
  useOfAi: { _tag: 'NotAnswered' },
})
