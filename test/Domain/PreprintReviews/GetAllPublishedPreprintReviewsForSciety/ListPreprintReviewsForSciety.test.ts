import { Array, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetAllPublishedPreprintReviewsForSciety/ListPreprintReviewsForSciety.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const preprintReviewImported = ({
  id,
  published,
  authors = [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') }],
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors?: Events.PreprintReviewImported['authors']
}) =>
  new Events.PreprintReviewImported({
    authors,
    otherAuthors: 0,
    doi: Doi.Doi(`10.5281/zenodo.${id}`),
    id,
    license: 'CC-BY-4.0',
    published,
    preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi(`10.1101/${id}`) }),
    live: false,
    useOfAi: { _tag: 'No' },
    competingInterests: { _tag: 'No' },
    language: 'en',
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
    topics: [],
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
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  authors?: _.PreprintReviewForSciety['authors']
}): _.PreprintReviewForSciety => ({
  authors,
  doi: Doi.Doi(`10.5281/zenodo.${id}`),
  id,
  preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi(`10.1101/${id}`) }),
  published,
})

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')
const invitedOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')

const unpublishedPreprintReviewImported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'pseudonym',
  otherAuthors: [],
  preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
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
  preprintReviewWasAssignedADoi,
  preprintReviewWasPublished,
]

const expectedUuidReview = {
  authors: [{ orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'pseudonym' }],
  doi: Doi.Doi('10.5281/zenodo.67890'),
  id: preprintReviewId,
  preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  published: Temporal.Instant.from('2026-11-02T09:00:00Z'),
} satisfies _.PreprintReviewForSciety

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
    'a preprint review with a UUID that has not been published',
    [unpublishedPreprintReviewImported, preprintReviewWasAssignedADoi],
    [],
  ],
  [
    'without a withdrawn preprint review with a UUID',
    [...uuidReviewPublished, preprintReviewWasWithdrawn(preprintReviewId)],
    [],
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
  const { initialState, updateStateWithEvents, query } = _.ListPreprintReviewsForSciety

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
