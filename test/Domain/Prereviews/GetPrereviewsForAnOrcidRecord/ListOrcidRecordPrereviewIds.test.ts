import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewsForAnOrcidRecord/ListOrcidRecordPrereviewIds.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')

const preprintReviewImported = ({
  id,
  published,
  authors,
  useOfAi = { _tag: 'No' },
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors: Events.PreprintReviewImported['authors']
  useOfAi?: Events.PreprintReviewImported['useOfAi']
}) =>
  new Events.PreprintReviewImported({
    authors,
    otherAuthors: 0,
    doi: Doi.Doi(`10.5281/zenodo.${id}`),
    id,
    license: 'CC-BY-4.0',
    published,
    preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') }),
    live: false,
    useOfAi,
    competingInterests: { _tag: 'No' },
    language: 'en',
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
    topics: [],
  })

const publicPersona = (orcidId: OrcidId.OrcidId) => ({ _tag: 'PublicPersona', name: Option.none(), orcidId }) as const

const pseudonymPersona = (orcidId: OrcidId.OrcidId) => ({ _tag: 'PseudonymPersona', orcidId }) as const

const unknownAuthor = { _tag: 'Unknown', name: Option.none() } as const

const preprintReviewWithdrawalImported = (preprintReviewId: number) =>
  new Events.PreprintReviewWithdrawalImported({
    preprintReviewId,
    withdrawnAt: 'not available from import source',
    reason: { _tag: 'CodeOfConductViolation' },
  })

const preprintReviewWasWithdrawn = (preprintReviewId: Uuid.Uuid | number) =>
  new Events.PreprintReviewWasWithdrawn({
    preprintReviewId,
    withdrawnAt: Temporal.Instant.from('2026-12-03T12:00:00Z'),
    reason: 'requested-by-author',
  })

const authorChoicesForAReviewImported = (reviewId: number, orcidId: OrcidId.OrcidId, persona: 'public' | 'pseudonym') =>
  new Events.AuthorChoicesForAReviewImported({
    reviewId,
    orcidId,
    persona,
    confirmedAt: Temporal.Instant.from('2026-11-10T09:00:00Z'),
  })

const personaForAPreprintReviewChosen = (
  reviewId: Uuid.Uuid | number,
  orcidId: OrcidId.OrcidId,
  persona: 'public' | 'pseudonym',
) => new Events.PersonaForAReviewChosen({ reviewId, orcidId, persona })

const authorChoicesForAPreprintReviewConfirmed = (reviewId: Uuid.Uuid | number, orcidId: OrcidId.OrcidId) =>
  new Events.AuthorChoicesForAReviewConfirmed({
    reviewId,
    orcidId,
    confirmedAt: Temporal.Instant.from('2026-11-10T09:00:00Z'),
  })

const assignedAuthorInviteImported = (
  preprintReviewId: number,
  orcidId: OrcidId.OrcidId,
  persona: 'public' | 'pseudonym',
) =>
  new Events.AuthorInviteForAPreprintReviewImported({
    invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
    preprintReviewId,
    status: {
      _tag: 'Assigned',
      emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')),
      orcidId,
      persona,
    },
  })

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const unpublishedPreprintReviewImported = (
  authorId: OrcidId.OrcidId,
  persona: 'public' | 'pseudonym',
  useOfAi: Events.UnpublishedPreprintReviewImported['useOfAi'] = { _tag: 'No' },
) =>
  new Events.UnpublishedPreprintReviewImported({
    preprintReviewId,
    authorId,
    persona,
    preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') }),
    license: 'CC-BY-4.0',
    useOfAi,
    competingInterests: { _tag: 'No' },
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
  })

const preprintReviewWasPublished = new Events.PreprintReviewWasPublished({
  preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-11-05T09:00:00Z'),
})

const datasetReviewId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const datasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const invitationId = Uuid.Uuid('2da3f8dc-b177-47be-87e2-bd511565c85a')

const datasetReviewWasStarted = (authorId: OrcidId.OrcidId) =>
  new Events.DatasetReviewWasStarted({ authorId, datasetId, datasetReviewId })

const personaForDatasetReviewWasChosen = (persona: 'public' | 'pseudonym') =>
  new Events.PersonaForDatasetReviewWasChosen({ datasetReviewId, persona })

const answeredIfOthersNeedToBeListedOnTheReview = new Events.AnsweredIfOthersNeedToBeListedOnTheReview({
  datasetReviewId,
  answer: 'yes',
})

const authorInviteAccepted = (orcidId: OrcidId.OrcidId) =>
  new Events.AuthorInviteAccepted({
    invitationId,
    reviewId: datasetReviewId,
    orcidId,
    acceptedAt: Temporal.Instant.from('2026-11-01T12:00:00Z'),
  })

const personaForAReviewChosen = (orcidId: OrcidId.OrcidId, persona: 'public' | 'pseudonym') =>
  new Events.PersonaForAReviewChosen({ reviewId: datasetReviewId, orcidId, persona })

const authorChoicesForAReviewConfirmed = (orcidId: OrcidId.OrcidId) =>
  new Events.AuthorChoicesForAReviewConfirmed({
    reviewId: datasetReviewId,
    orcidId,
    confirmedAt: Temporal.Instant.from('2026-11-01T13:00:00Z'),
  })

const declaredIfAiWasUsed = (answer: 'yes' | 'no') =>
  new Events.DeclaredIfAiWasUsedToGenerateNewIdeasForADatasetReview({
    datasetReviewId,
    generativeAiIdeas: answer === 'yes' ? { answer, detail: Option.none() } : { answer },
  })

const datasetReviewWasPublished = new Events.DatasetReviewWasPublished({
  datasetReviewId,
  publicationDate: Temporal.Instant.from('2026-11-02T12:00:00Z'),
})

const coAuthoredDatasetReview = (persona: 'public' | 'pseudonym') => [
  datasetReviewWasStarted(otherOrcidId),
  answeredIfOthersNeedToBeListedOnTheReview,
  authorInviteAccepted(orcidId),
  personaForAReviewChosen(orcidId, persona),
  authorChoicesForAReviewConfirmed(orcidId),
  datasetReviewWasPublished,
]

const reviews = Array.make(
  preprintReviewImported({
    id: 1,
    published: Temporal.Instant.from('2026-11-01T09:00:00Z'),
    authors: [publicPersona(orcidId)],
  }),
  preprintReviewImported({
    id: 2,
    published: Temporal.PlainDate.from('2026-11-02'),
    authors: [pseudonymPersona(orcidId)],
  }),
  preprintReviewImported({
    id: 3,
    published: Temporal.Instant.from('2026-11-03T09:00:00Z'),
    authors: [publicPersona(otherOrcidId), unknownAuthor],
  }),
  preprintReviewImported({
    id: 4,
    published: Temporal.Instant.from('2026-11-04T09:00:00Z'),
    authors: [pseudonymPersona(otherOrcidId), publicPersona(orcidId)],
  }),
)

test.each<[string, ReadonlyArray<Events.Event>, _.Input, _.Result]>([
  ['no events', [], { orcidId, persona: 'public' }, []],
  [
    'ignores a withdrawn preprint review with a UUID',
    [preprintReviewWasWithdrawn(Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'))],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'only their public reviews',
    reviews,
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 4 }), _.OrcidRecordPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'only their pseudonymous reviews',
    reviews,
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 2 })],
  ],
  [
    'without withdrawn reviews',
    [...reviews, preprintReviewWasWithdrawn(4)],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'without reviews with imported withdrawals',
    [...reviews, preprintReviewWithdrawalImported(4)],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'a review they were invited to',
    [...reviews, authorChoicesForAReviewImported(3, orcidId, 'pseudonym')],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 3 }), _.OrcidRecordPrereviewId.PreprintReview({ id: 2 })],
  ],
  [
    'a review they were invited to, with another persona',
    [...reviews, authorChoicesForAReviewImported(3, orcidId, 'pseudonym')],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 4 }), _.OrcidRecordPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'author choices recorded before the review was imported',
    [authorChoicesForAReviewImported(3, orcidId, 'public'), ...reviews],
    { orcidId, persona: 'public' },
    [
      _.OrcidRecordPrereviewId.PreprintReview({ id: 4 }),
      _.OrcidRecordPrereviewId.PreprintReview({ id: 3 }),
      _.OrcidRecordPrereviewId.PreprintReview({ id: 1 }),
    ],
  ],
  [
    'author choices for a review that was not imported',
    [authorChoicesForAReviewImported(5, orcidId, 'public')],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a review they confirmed their choices on',
    [
      ...reviews,
      personaForAPreprintReviewChosen(3, orcidId, 'pseudonym'),
      authorChoicesForAPreprintReviewConfirmed(3, orcidId),
    ],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 3 }), _.OrcidRecordPrereviewId.PreprintReview({ id: 2 })],
  ],
  [
    'a review they confirmed their choices on, with a persona from an imported invite',
    [
      assignedAuthorInviteImported(3, orcidId, 'pseudonym'),
      ...reviews,
      authorChoicesForAPreprintReviewConfirmed(3, orcidId),
    ],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 3 }), _.OrcidRecordPrereviewId.PreprintReview({ id: 2 })],
  ],
  [
    'a review they chose a persona for without confirming',
    [...reviews, personaForAPreprintReviewChosen(3, orcidId, 'pseudonym')],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 2 })],
  ],
  [
    'a review with a UUID they wrote with the persona, mixed with others by publication time',
    [...reviews, unpublishedPreprintReviewImported(orcidId, 'pseudonym'), preprintReviewWasPublished],
    { orcidId, persona: 'pseudonym' },
    [
      _.OrcidRecordPrereviewId.PreprintReview({ id: preprintReviewId }),
      _.OrcidRecordPrereviewId.PreprintReview({ id: 2 }),
    ],
  ],
  [
    'a review with a UUID they wrote with another persona',
    [unpublishedPreprintReviewImported(orcidId, 'pseudonym'), preprintReviewWasPublished],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a review with a UUID they wrote that is not published',
    [unpublishedPreprintReviewImported(orcidId, 'public')],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a review with a UUID they confirmed their choices on',
    [
      unpublishedPreprintReviewImported(otherOrcidId, 'public'),
      personaForAPreprintReviewChosen(preprintReviewId, orcidId, 'pseudonym'),
      authorChoicesForAPreprintReviewConfirmed(preprintReviewId, orcidId),
      preprintReviewWasPublished,
    ],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: preprintReviewId })],
  ],
  [
    'without a withdrawn review with a UUID',
    [
      unpublishedPreprintReviewImported(orcidId, 'public'),
      preprintReviewWasPublished,
      preprintReviewWasWithdrawn(preprintReviewId),
    ],
    { orcidId, persona: 'public' },
    [],
  ],
  ['someone with no reviews', reviews, { orcidId: OrcidId.OrcidId('0000-0003-4921-6155'), persona: 'public' }, []],
  [
    'a dataset review they started, mixed with preprint reviews by publication time',
    [...reviews, datasetReviewWasStarted(orcidId), datasetReviewWasPublished],
    { orcidId, persona: 'public' },
    [
      _.OrcidRecordPrereviewId.PreprintReview({ id: 4 }),
      _.OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId }),
      _.OrcidRecordPrereviewId.PreprintReview({ id: 1 }),
    ],
  ],
  [
    'a dataset review they started with a pseudonym',
    [datasetReviewWasStarted(orcidId), personaForDatasetReviewWasChosen('pseudonym'), datasetReviewWasPublished],
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId })],
  ],
  [
    'a dataset review they started with a pseudonym, on their public profile',
    [datasetReviewWasStarted(orcidId), personaForDatasetReviewWasChosen('pseudonym'), datasetReviewWasPublished],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a dataset review they started that is not published',
    [datasetReviewWasStarted(orcidId)],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a dataset review they co-authored',
    coAuthoredDatasetReview('pseudonym'),
    { orcidId, persona: 'pseudonym' },
    [_.OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId })],
  ],
  [
    'a dataset review they co-authored, with another persona',
    coAuthoredDatasetReview('pseudonym'),
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a dataset review they co-authored without confirming their choices',
    [
      datasetReviewWasStarted(otherOrcidId),
      answeredIfOthersNeedToBeListedOnTheReview,
      authorInviteAccepted(orcidId),
      personaForAReviewChosen(orcidId, 'public'),
      datasetReviewWasPublished,
    ],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a dataset review they co-authored that does not list other authors',
    [
      datasetReviewWasStarted(otherOrcidId),
      authorInviteAccepted(orcidId),
      personaForAReviewChosen(orcidId, 'public'),
      authorChoicesForAReviewConfirmed(orcidId),
      datasetReviewWasPublished,
    ],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'not a preprint review declaring use of AI',
    [
      preprintReviewImported({
        id: 5,
        published: Temporal.Instant.from('2026-11-05T09:00:00Z'),
        authors: [publicPersona(orcidId)],
        useOfAi: { _tag: 'Yes', comment: Option.none() },
      }),
    ],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a preprint review that did not answer about AI',
    [
      preprintReviewImported({
        id: 5,
        published: Temporal.Instant.from('2026-11-05T09:00:00Z'),
        authors: [publicPersona(orcidId)],
        useOfAi: { _tag: 'NotAnswered' },
      }),
    ],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.PreprintReview({ id: 5 })],
  ],
  [
    'not a review with a UUID declaring use of AI',
    [
      unpublishedPreprintReviewImported(orcidId, 'public', { _tag: 'Yes', comment: Option.none() }),
      preprintReviewWasPublished,
    ],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'not a dataset review declaring use of AI',
    [datasetReviewWasStarted(orcidId), declaredIfAiWasUsed('yes'), datasetReviewWasPublished],
    { orcidId, persona: 'public' },
    [],
  ],
  [
    'a dataset review declaring no use of AI',
    [datasetReviewWasStarted(orcidId), declaredIfAiWasUsed('no'), datasetReviewWasPublished],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId })],
  ],
  [
    'a dataset review that changed its answer about AI to no',
    [
      datasetReviewWasStarted(orcidId),
      declaredIfAiWasUsed('yes'),
      declaredIfAiWasUsed('no'),
      datasetReviewWasPublished,
    ],
    { orcidId, persona: 'public' },
    [_.OrcidRecordPrereviewId.DatasetReview({ id: datasetReviewId })],
  ],
  [
    'a dataset review someone else started',
    [datasetReviewWasStarted(otherOrcidId), datasetReviewWasPublished],
    { orcidId, persona: 'public' },
    [],
  ],
])('%s', (_name, events, input, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListOrcidRecordPrereviewIds

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
