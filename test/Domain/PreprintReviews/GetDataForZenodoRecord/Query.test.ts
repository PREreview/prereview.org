import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetDataForZenodoRecord/Query.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, NonEmptyString, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5') satisfies _.Input

const otherReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const clubId = Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009')

const otherClubId = Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'pseudonym',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC0-1.0',
  useOfAi: { _tag: 'Yes', comment: Option.some(NonEmptyString.NonEmptyString('Some AI')) },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const structuredQuestions = {
  introductionMatches: { answer: 'yes', comment: Option.none() },
  methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
  conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
  dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
  findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
  advancingKnowledge: { answer: 'highly', comment: Option.none() },
  languageEditing: { answer: 'no', comment: Option.none() },
  wouldRecommend: { answer: 'yes', comment: Option.none() },
  readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
} satisfies Extract<_.DataForZenodoRecordDetails['content'], { _tag: 'Structured' }>['questions']

const invited = (invitationId: Uuid.Uuid, preprintReviewId = input) =>
  new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
    preprintReviewId,
    invitationId,
    contactDetails: Option.none(),
  })

const categorized = new Events.PreprintReviewWasCategorized({
  preprintReviewId: input,
  language: 'pt',
  topics: ['11251', '12030'],
})

const requested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId: input,
  requestedAt: Temporal.Instant.from('2026-12-16T14:00:00Z'),
})

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId: input,
  publicationDate: Temporal.Instant.from('2026-12-16T14:10:00Z'),
})

const expected = {
  author: { orcidId: imported.authorId, persona: imported.persona },
  anonymousAuthors: 0,
  clubId: Option.none(),
  language: 'pt',
  topics: ['11251', '12030'],
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  competingInterests: imported.competingInterests,
  useOfAi: imported.useOfAi,
  license: imported.license,
  preprintId: imported.preprintId,
} satisfies _.DataForZenodoRecordDetails

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new _.UnknownPreprintReview())],
  [
    'another review',
    [new Events.UnpublishedPreprintReviewImported({ ...imported, preprintReviewId: otherReviewId })],
    Result.fail(new _.UnknownPreprintReview()),
  ],
  ['not requested', [imported, categorized], Result.fail(new _.PublicationOfPreprintReviewWasNotRequested())],
  ['not categorized', [imported, requested], Result.fail(new _.PreprintReviewHasNotBeenCategorized())],
  ['published', [imported, categorized, requested, published], Result.fail(new _.PreprintReviewHasBeenPublished())],
  ['ready', [imported, categorized, requested], Result.succeed(expected)],
  [
    'recategorized',
    [
      imported,
      categorized,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input, language: 'es', topics: ['10001'] }),
      requested,
    ],
    Result.succeed({ ...expected, language: 'es', topics: ['10001'] }),
  ],
  [
    'recategorized topics',
    [
      imported,
      categorized,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input, topics: ['10001'] }),
      requested,
    ],
    Result.succeed({ ...expected, topics: ['10001'] }),
  ],
  [
    'with invites',
    [
      imported,
      invited(Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')),
      invited(Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')),
      invited(Uuid.Uuid('2da3f8dc-b177-47be-87e2-bd511565c85a'), otherReviewId),
      categorized,
      requested,
    ],
    Result.succeed({ ...expected, anonymousAuthors: 2 }),
  ],
  [
    'in a club',
    [new Events.UnpublishedPreprintReviewImported({ ...imported, club: clubId }), categorized, requested],
    Result.succeed({ ...expected, clubId: Option.some(clubId) }),
  ],
  [
    'moved to another club',
    [
      new Events.UnpublishedPreprintReviewImported({ ...imported, club: clubId }),
      new Events.PreprintReviewWasAddedToAClub({ preprintReviewId: input, clubId: otherClubId }),
      categorized,
      requested,
    ],
    Result.succeed({ ...expected, clubId: Option.some(otherClubId) }),
  ],
  [
    'structured',
    [
      new Events.UnpublishedPreprintReviewImported({
        ...imported,
        content: { _tag: 'Structured', ...structuredQuestions },
      }),
      categorized,
      requested,
    ],
    Result.succeed({ ...expected, content: { _tag: 'Structured', questions: structuredQuestions } }),
  ],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
