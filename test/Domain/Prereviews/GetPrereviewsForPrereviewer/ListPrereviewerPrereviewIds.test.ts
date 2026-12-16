import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewsForPrereviewer/ListPrereviewerPrereviewIds.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')

const preprintReviewImported = ({
  id,
  published,
  authors,
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors: Events.PreprintReviewImported['authors']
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
    useOfAi: { _tag: 'No' },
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

const unpublishedPreprintReviewImported = (authorId: OrcidId.OrcidId, persona: 'public' | 'pseudonym') =>
  new Events.UnpublishedPreprintReviewImported({
    preprintReviewId,
    authorId,
    persona,
    otherAuthors: [],
    preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') }),
    license: 'CC-BY-4.0',
    useOfAi: { _tag: 'No' },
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

const id = (prereviewId: number | Uuid.Uuid) =>
  typeof prereviewId === 'number'
    ? _.PrereviewerPrereviewId.PreprintReview({ id: prereviewId })
    : _.PrereviewerPrereviewId.DatasetReview({ id: prereviewId })

test.each<[string, ReadonlyArray<Events.Event>, _.Input, _.Result]>([
  ['no events', [], orcidId, []],
  [
    'ignores a withdrawn preprint review with a UUID',
    [preprintReviewWasWithdrawn(Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'))],
    orcidId,
    [],
  ],
  ['all their preprint reviews, whatever the persona, newest first', reviews, orcidId, [id(4), id(2), id(1)]],
  ['without withdrawn preprint reviews', [...reviews, preprintReviewWasWithdrawn(2)], orcidId, [id(4), id(1)]],
  [
    'without preprint reviews with imported withdrawals',
    [...reviews, preprintReviewWithdrawalImported(2)],
    orcidId,
    [id(4), id(1)],
  ],
  [
    'a preprint review they were invited to',
    [...reviews, authorChoicesForAReviewImported(3, orcidId, 'pseudonym')],
    orcidId,
    [id(4), id(3), id(2), id(1)],
  ],
  [
    'a preprint review they confirmed their choices on',
    [
      ...reviews,
      personaForAPreprintReviewChosen(3, orcidId, 'pseudonym'),
      authorChoicesForAPreprintReviewConfirmed(3, orcidId),
    ],
    orcidId,
    [id(4), id(3), id(2), id(1)],
  ],
  [
    'a preprint review they confirmed their choices on, with a persona from an imported invite',
    [
      assignedAuthorInviteImported(3, orcidId, 'pseudonym'),
      ...reviews,
      authorChoicesForAPreprintReviewConfirmed(3, orcidId),
    ],
    orcidId,
    [id(4), id(3), id(2), id(1)],
  ],
  [
    'a preprint review they chose a persona for without confirming',
    [...reviews, personaForAPreprintReviewChosen(3, orcidId, 'pseudonym')],
    orcidId,
    [id(4), id(2), id(1)],
  ],
  [
    'author choices recorded before the preprint review was imported',
    [authorChoicesForAReviewImported(3, orcidId, 'public'), ...reviews],
    orcidId,
    [id(4), id(3), id(2), id(1)],
  ],
  [
    'author choices for a preprint review that was not imported',
    [authorChoicesForAReviewImported(5, orcidId, 'public')],
    orcidId,
    [],
  ],
  [
    'a dataset review they started, mixed with preprint reviews by publication time',
    [...reviews, datasetReviewWasStarted(orcidId), datasetReviewWasPublished],
    orcidId,
    [id(4), id(datasetReviewId), id(2), id(1)],
  ],
  [
    'a dataset review they started with a pseudonym',
    [datasetReviewWasStarted(orcidId), personaForDatasetReviewWasChosen('pseudonym'), datasetReviewWasPublished],
    orcidId,
    [id(datasetReviewId)],
  ],
  ['a dataset review they started that is not published', [datasetReviewWasStarted(orcidId)], orcidId, []],
  ['a dataset review they co-authored', coAuthoredDatasetReview('pseudonym'), orcidId, [id(datasetReviewId)]],
  [
    'a dataset review they co-authored without confirming their choices',
    [
      datasetReviewWasStarted(otherOrcidId),
      answeredIfOthersNeedToBeListedOnTheReview,
      authorInviteAccepted(orcidId),
      personaForAReviewChosen(orcidId, 'public'),
      datasetReviewWasPublished,
    ],
    orcidId,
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
    orcidId,
    [],
  ],
  [
    'a dataset review someone else started',
    [datasetReviewWasStarted(otherOrcidId), datasetReviewWasPublished],
    orcidId,
    [],
  ],
  [
    'a preprint review with a UUID they wrote, mixed with others by publication time',
    [...reviews, unpublishedPreprintReviewImported(orcidId, 'pseudonym'), preprintReviewWasPublished],
    orcidId,
    [_.PrereviewerPrereviewId.PreprintReview({ id: preprintReviewId }), id(4), id(2), id(1)],
  ],
  [
    'a preprint review with a UUID they wrote that is not published',
    [unpublishedPreprintReviewImported(orcidId, 'public')],
    orcidId,
    [],
  ],
  [
    'a preprint review with a UUID someone else wrote',
    [unpublishedPreprintReviewImported(otherOrcidId, 'public'), preprintReviewWasPublished],
    orcidId,
    [],
  ],
  [
    'a preprint review with a UUID they confirmed their choices on',
    [
      unpublishedPreprintReviewImported(otherOrcidId, 'public'),
      personaForAPreprintReviewChosen(preprintReviewId, orcidId, 'pseudonym'),
      authorChoicesForAPreprintReviewConfirmed(preprintReviewId, orcidId),
      preprintReviewWasPublished,
    ],
    orcidId,
    [_.PrereviewerPrereviewId.PreprintReview({ id: preprintReviewId })],
  ],
  [
    'a preprint review with a UUID they chose a persona for without confirming',
    [
      unpublishedPreprintReviewImported(otherOrcidId, 'public'),
      preprintReviewWasPublished,
      personaForAPreprintReviewChosen(preprintReviewId, orcidId, 'pseudonym'),
    ],
    orcidId,
    [],
  ],
  [
    'without a withdrawn preprint review with a UUID',
    [
      unpublishedPreprintReviewImported(orcidId, 'public'),
      preprintReviewWasPublished,
      preprintReviewWasWithdrawn(preprintReviewId),
    ],
    orcidId,
    [],
  ],
  ['someone with no reviews', reviews, OrcidId.OrcidId('0000-0003-4921-6155'), []],
])('%s', (_name, events, input, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListPrereviewerPrereviewIds

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
