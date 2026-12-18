import { Array, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetAllPublishedPreprintReviewsForReviewsData/ListPreprintReviewsForReviewsData.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const preprintReviewImported = ({
  id,
  published,
  authors = [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') }],
  club,
  content = { _tag: 'Full', text: html`<p>Hello</p>` },
  language = 'en',
  live = false,
  topics = [],
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors?: Events.PreprintReviewImported['authors']
  club?: Uuid.Uuid
  content?: Events.PreprintReviewImported['content']
  language?: Events.PreprintReviewImported['language']
  live?: boolean
  topics?: Events.PreprintReviewImported['topics']
}) =>
  new Events.PreprintReviewImported({
    authors,
    otherAuthors: 0,
    doi: Doi.Doi(`10.5281/zenodo.${id}`),
    id,
    license: 'CC-BY-4.0',
    published,
    preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi(`10.1101/${id}`) }),
    live,
    useOfAi: { _tag: 'No' },
    competingInterests: { _tag: 'No' },
    language,
    content,
    topics,
    ...(club !== undefined ? { club } : {}),
  })

const preprintReviewWithdrawalImported = (id: number) =>
  new Events.PreprintReviewWithdrawalImported({
    preprintReviewId: id,
    withdrawnAt: 'not available from import source',
    reason: { _tag: 'CodeOfConductViolation' },
  })

const preprintReviewWasWithdrawn = (id: Uuid.Uuid | number) =>
  new Events.PreprintReviewWasWithdrawn({
    preprintReviewId: id,
    withdrawnAt: Temporal.Instant.from('2026-12-03T12:00:00Z'),
    reason: 'requested-by-author',
  })

const expected = ({
  id,
  published,
  authors = [{ orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' }],
  club,
  language = 'en',
  live = false,
  structured = false,
  topics = [],
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors?: _.PreprintReviewForReviewsData['authors']
  club?: Uuid.Uuid
  language?: _.PreprintReviewForReviewsData['language']
  live?: boolean
  structured?: boolean
  topics?: _.PreprintReviewForReviewsData['topics']
}): _.PreprintReviewForReviewsData => ({
  authors,
  club,
  doi: Doi.Doi(`10.5281/zenodo.${id}`),
  id,
  language,
  live,
  preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi(`10.1101/${id}`) }),
  published,
  structured,
  topics,
})

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')
const clubId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const invitedOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')

const unpublishedPreprintReviewImported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'pseudonym',
  club: clubId,
  preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: {
    _tag: 'Structured',
    introductionMatches: { answer: 'yes', comment: Option.none() },
    methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
    conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
    dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
    findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
    advancingKnowledge: { answer: 'highly', comment: Option.none() },
    languageEditing: { answer: 'no', comment: Option.none() },
    wouldRecommend: { answer: 'yes', comment: Option.none() },
    readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
  },
})

const preprintReviewWasCategorized = new Events.PreprintReviewWasCategorized({
  preprintReviewId,
  language: 'pt',
  topics: ['11251'],
})

const preprintReviewWasAssignedADoi = new Events.PreprintReviewWasAssignedADoi({
  preprintReviewId,
  doi: Doi.Doi('10.5281/zenodo.67890'),
})

const preprintReviewWasPublished = new Events.PreprintReviewWasPublished({
  preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-11-02T09:00:00Z'),
})

const uuidReviewPublished = [
  unpublishedPreprintReviewImported,
  preprintReviewWasCategorized,
  preprintReviewWasAssignedADoi,
  preprintReviewWasPublished,
]

const expectedUuidReview = {
  authors: [{ orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'pseudonym' }],
  club: clubId,
  doi: Doi.Doi('10.5281/zenodo.67890'),
  id: preprintReviewId,
  language: 'pt',
  live: false,
  preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  published: Temporal.Instant.from('2026-11-02T09:00:00Z'),
  structured: true,
  topics: ['11251'],
} satisfies _.PreprintReviewForReviewsData

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], []],
  [
    'ignores a withdrawn preprint review with a UUID',
    [preprintReviewWasWithdrawn(Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'))],
    [],
  ],
  [
    'without withdrawn preprint reviews',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      preprintReviewWasWithdrawn(2),
    ],
    [expected({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') })],
  ],
  [
    'without preprint reviews with imported withdrawals',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      preprintReviewWithdrawalImported(2),
    ],
    [expected({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') })],
  ],
  [
    'all preprint reviews, newest first',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewImported({ id: 2, published: Temporal.PlainDate.from('2026-11-03') }),
      preprintReviewImported({ id: 3, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
    ],
    [
      expected({ id: 2, published: Temporal.PlainDate.from('2026-11-03') }),
      expected({ id: 3, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      expected({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
    ],
  ],
  [
    'with details of the review',
    [
      preprintReviewImported({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        club: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
        content: {
          _tag: 'Structured',
          introductionMatches: { answer: 'yes', comment: Option.none() },
          methodsAppropriate: { answer: 'highly-appropriate', comment: Option.none() },
          conclusionsSupported: { answer: 'highly-supported', comment: Option.none() },
          dataPresentation: { answer: 'highly-appropriate-and-clear', comment: Option.none() },
          findingsNextSteps: { answer: 'very-clearly', comment: Option.none() },
          advancingKnowledge: { answer: 'highly', comment: Option.none() },
          languageEditing: { answer: 'no', comment: Option.none() },
          wouldRecommend: { answer: 'yes', comment: Option.none() },
          readyForAttention: { answer: 'yes-as-is', comment: Option.none() },
        },
        language: 'pt',
        live: true,
        topics: ['11251', '10002'],
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        club: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
        language: 'pt',
        live: true,
        structured: true,
        topics: ['11251', '10002'],
      }),
    ],
  ],
  [
    'with authors in either persona, but not unknown authors',
    [
      preprintReviewImported({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        authors: [
          { _tag: 'PseudonymPersona', orcidId: OrcidId.OrcidId('0000-0002-6109-0367') },
          { _tag: 'Unknown', name: Option.none() },
          { _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') },
        ],
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        authors: [
          { orcidId: OrcidId.OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' },
          { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
        ],
      }),
    ],
  ],
  [
    'with authors who accepted an invite',
    [
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
      new Events.AuthorChoicesForAReviewImported({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
        persona: 'pseudonym',
        confirmedAt: Temporal.Instant.from('2026-11-02T09:00:00Z'),
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        authors: [
          { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
          { orcidId: OrcidId.OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' },
        ],
      }),
    ],
  ],
  [
    'ignores authors who accepted an invite before the import, as the import already includes them',
    [
      new Events.AuthorChoicesForAReviewImported({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
        persona: 'public',
        confirmedAt: Temporal.Instant.from('2026-10-31T09:00:00Z'),
      }),
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
    ],
    [expected({ id: 1, published: Temporal.PlainDate.from('2026-11-01') })],
  ],
  [
    'with authors who confirmed their choices',
    [
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
      new Events.PersonaForAReviewChosen({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
        persona: 'pseudonym',
      }),
      new Events.AuthorChoicesForAReviewConfirmed({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
        confirmedAt: Temporal.Instant.from('2026-11-02T09:00:00Z'),
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        authors: [
          { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
          { orcidId: OrcidId.OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' },
        ],
      }),
    ],
  ],
  [
    'with authors who confirmed their choices, using a persona from an imported invite',
    [
      new Events.AuthorInviteForAPreprintReviewImported({
        invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
        preprintReviewId: 1,
        status: {
          _tag: 'Assigned',
          emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')),
          orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
          persona: 'pseudonym',
        },
      }),
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
      new Events.AuthorChoicesForAReviewConfirmed({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
        confirmedAt: Temporal.Instant.from('2026-11-02T09:00:00Z'),
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        authors: [
          { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
          { orcidId: OrcidId.OrcidId('0000-0002-6109-0367'), persona: 'pseudonym' },
        ],
      }),
    ],
  ],
  [
    'ignores authors who confirmed their choices before the import, as the import already includes them',
    [
      new Events.PersonaForAReviewChosen({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
        persona: 'public',
      }),
      new Events.AuthorChoicesForAReviewConfirmed({
        reviewId: 1,
        orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
        confirmedAt: Temporal.Instant.from('2026-10-31T09:00:00Z'),
      }),
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
    ],
    [expected({ id: 1, published: Temporal.PlainDate.from('2026-11-01') })],
  ],
  [
    'with a club it was added to',
    [
      preprintReviewImported({ id: 1, published: Temporal.PlainDate.from('2026-11-01') }),
      new Events.PreprintReviewWasAddedToAClub({
        preprintReviewId: 1,
        clubId: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        club: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
      }),
    ],
  ],
  [
    'with a club it was moved to',
    [
      preprintReviewImported({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        club: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
      }),
      new Events.PreprintReviewWasAddedToAClub({
        preprintReviewId: 1,
        clubId: Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec'),
      }),
    ],
    [
      expected({
        id: 1,
        published: Temporal.PlainDate.from('2026-11-01'),
        club: Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec'),
      }),
    ],
  ],
  [
    'ignores a preprint review with a UUID added to a club',
    [
      new Events.PreprintReviewWasAddedToAClub({
        preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
        clubId: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
      }),
    ],
    [],
  ],
  [
    'a preprint review with a UUID, mixed with others by publication time',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      ...uuidReviewPublished,
      preprintReviewImported({ id: 3, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
    ],
    [
      expected({ id: 3, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
      expectedUuidReview,
      expected({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
    ],
  ],
  [
    'a preprint review with a UUID recategorized before publication',
    [
      unpublishedPreprintReviewImported,
      preprintReviewWasCategorized,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId, language: 'es', topics: ['10009'] }),
      preprintReviewWasAssignedADoi,
      preprintReviewWasPublished,
    ],
    [{ ...expectedUuidReview, language: 'es', topics: ['10009'] }],
  ],
  [
    'a preprint review with a UUID recategorized after publication',
    [
      ...uuidReviewPublished,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId, language: 'es', topics: ['10009'] }),
    ],
    [{ ...expectedUuidReview, language: 'es', topics: ['10009'] }],
  ],
  [
    'a preprint review with a UUID with recategorized topics',
    [...uuidReviewPublished, new Events.PreprintReviewWasRecategorized({ preprintReviewId, topics: ['10009'] })],
    [{ ...expectedUuidReview, topics: ['10009'] }],
  ],
  [
    'a preprint review with a UUID that has not been published',
    [unpublishedPreprintReviewImported, preprintReviewWasCategorized, preprintReviewWasAssignedADoi],
    [],
  ],
  [
    'without a withdrawn preprint review with a UUID',
    [...uuidReviewPublished, preprintReviewWasWithdrawn(preprintReviewId)],
    [],
  ],
  [
    'a preprint review with a UUID moved to another club',
    [
      ...uuidReviewPublished,
      new Events.PreprintReviewWasAddedToAClub({
        preprintReviewId,
        clubId: Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec'),
      }),
    ],
    [{ ...expectedUuidReview, club: Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec') }],
  ],
  [
    'a preprint review with a UUID with authors who confirmed their choices',
    [
      ...uuidReviewPublished,
      new Events.PersonaForAReviewChosen({ reviewId: preprintReviewId, orcidId: invitedOrcidId, persona: 'public' }),
      new Events.AuthorChoicesForAReviewConfirmed({
        reviewId: preprintReviewId,
        orcidId: invitedOrcidId,
        confirmedAt: Temporal.Instant.from('2026-11-04T09:00:00Z'),
      }),
    ],
    [
      {
        ...expectedUuidReview,
        authors: [...expectedUuidReview.authors, { orcidId: invitedOrcidId, persona: 'public' }],
      },
    ],
  ],
  [
    'ignores dataset reviews',
    [
      new Events.DatasetReviewWasPublished({
        datasetReviewId: Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753'),
        publicationDate: Temporal.Instant.from('2026-11-04T09:00:00Z'),
      }),
    ],
    [],
  ],
])('%s', (_name, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListPreprintReviewsForReviewsData

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
