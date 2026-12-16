import { Array, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetPublishedPreprintReviewsForAPreprint/ListPreprintReviewIds.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const indeterminatePreprintId = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const otherPreprintId = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })
const philsciPreprintId = new Preprints.PhilsciPreprintId({ value: 12345 })

const reviewImported = ({
  id,
  preprint,
  published,
}: {
  id: number
  preprint: Preprints.IndeterminatePreprintId
  published: Temporal.Instant | Temporal.PlainDate
}) =>
  new Events.PreprintReviewImported({
    authors: [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') }],
    otherAuthors: 0,
    doi: Doi.Doi(`10.5281/zenodo.${id}`),
    id,
    license: 'CC-BY-4.0',
    published,
    preprint,
    live: false,
    useOfAi: { _tag: 'No' },
    competingInterests: { _tag: 'No' },
    language: 'en',
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
    topics: [],
  })

const reviewWithdrawalImported = (id: number) =>
  new Events.PreprintReviewWithdrawalImported({
    preprintReviewId: id,
    withdrawnAt: 'not available from import source',
    reason: { _tag: 'CodeOfConductViolation' },
  })

const reviewWithdrawn = (id: Uuid.Uuid | number) =>
  new Events.PreprintReviewWasWithdrawn({
    preprintReviewId: id,
    withdrawnAt: Temporal.Instant.from('2026-12-03T12:00:00Z'),
    reason: 'requested-by-author',
  })

const unpublishedReviewImported = ({ id, preprint }: { id: Uuid.Uuid; preprint: Preprints.IndeterminatePreprintId }) =>
  new Events.UnpublishedPreprintReviewImported({
    preprintReviewId: id,
    authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
    persona: 'public',
    otherAuthors: [],
    preprintId: preprint,
    license: 'CC-BY-4.0',
    useOfAi: { _tag: 'No' },
    competingInterests: { _tag: 'No' },
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
  })

const reviewPublished = ({ id, publicationDate }: { id: Uuid.Uuid; publicationDate: Temporal.Instant }) =>
  new Events.PreprintReviewWasPublished({ preprintReviewId: id, publicationDate })

const uuid1 = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const uuid2 = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', preprintId, [], []],
  [
    'review with a UUID',
    preprintId,
    [
      unpublishedReviewImported({ id: uuid1, preprint: preprintId }),
      reviewPublished({ id: uuid1, publicationDate: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
    ],
    [uuid1],
  ],
  [
    'review with a UUID that has not been published',
    preprintId,
    [unpublishedReviewImported({ id: uuid1, preprint: preprintId })],
    [],
  ],
  [
    'review with a UUID of another preprint',
    preprintId,
    [
      unpublishedReviewImported({ id: uuid1, preprint: otherPreprintId }),
      reviewPublished({ id: uuid1, publicationDate: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
    ],
    [],
  ],
  [
    'review with a UUID withdrawn',
    preprintId,
    [
      unpublishedReviewImported({ id: uuid1, preprint: preprintId }),
      reviewPublished({ id: uuid1, publicationDate: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewWithdrawn(uuid1),
    ],
    [],
  ],
  [
    'reviews with a UUID and imported reviews, newest first',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      unpublishedReviewImported({ id: uuid1, preprint: preprintId }),
      unpublishedReviewImported({ id: uuid2, preprint: preprintId }),
      reviewPublished({ id: uuid2, publicationDate: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
      reviewPublished({ id: uuid1, publicationDate: Temporal.Instant.from('2026-11-04T09:00:00Z') }),
    ],
    [uuid1, 2, uuid2, 1],
  ],
  [
    'one review',
    preprintId,
    [reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') })],
    [1],
  ],
  [
    'several reviews, newest first',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
      reviewImported({ id: 3, preprint: preprintId, published: Temporal.PlainDate.from('2026-11-02') }),
    ],
    [2, 3, 1],
  ],
  [
    'a date-only review sorts as the start of its day',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.PlainDate.from('2026-11-02') }),
    ],
    [1, 2],
  ],
  [
    'reviews of other preprints',
    preprintId,
    [
      reviewImported({ id: 1, preprint: otherPreprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
    ],
    [2],
  ],
  [
    'a review recorded against an indeterminate preprint ID',
    preprintId,
    [
      reviewImported({
        id: 1,
        preprint: indeterminatePreprintId,
        published: Temporal.Instant.from('2026-11-01T09:00:00Z'),
      }),
    ],
    [1],
  ],
  [
    'a preprint without a DOI',
    philsciPreprintId,
    [reviewImported({ id: 1, preprint: philsciPreprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') })],
    [1],
  ],
  [
    'a withdrawn review',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      reviewWithdrawn(2),
    ],
    [1],
  ],
  [
    'a review with an imported withdrawal',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewImported({ id: 2, preprint: preprintId, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      reviewWithdrawalImported(2),
    ],
    [1],
  ],
  [
    'a withdrawn review of another preprint',
    preprintId,
    [
      reviewImported({ id: 1, preprint: preprintId, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      reviewImported({ id: 2, preprint: otherPreprintId, published: Temporal.Instant.from('2026-11-02T09:00:00Z') }),
      reviewWithdrawn(2),
    ],
    [1],
  ],
  [
    'many reviews',
    preprintId,
    Array.makeBy(150, index =>
      reviewImported({
        id: index + 1,
        preprint: preprintId,
        published: Temporal.Instant.from('2026-01-01T00:00:00Z').add({ hours: index }),
      }),
    ),
    Array.reverse(Array.makeBy(150, index => index + 1)),
  ],
])('%s', (_name, input, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListPreprintReviewIds

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
