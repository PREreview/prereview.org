import { Array, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewsForClub/ListClubPrereviewIds.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const preprintReviewImported = ({
  id,
  published,
  club,
}: {
  id: number
  published: Temporal.Instant | Temporal.PlainDate
  club?: Uuid.Uuid
}) =>
  new Events.PreprintReviewImported({
    authors: [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') }],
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
    ...(club !== undefined ? { club } : {}),
  })

const preprintReviewWasAddedToAClub = (preprintReviewId: Uuid.Uuid | number, clubId: Uuid.Uuid) =>
  new Events.PreprintReviewWasAddedToAClub({ preprintReviewId, clubId })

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

const datasetReviewWasAddedToAClub = (datasetReviewId: Uuid.Uuid, clubId: Uuid.Uuid) =>
  new Events.DatasetReviewWasAddedToAClub({ datasetReviewId, clubId })

const datasetReviewWasPublished = (
  datasetReviewId: Uuid.Uuid,
  publicationDate: Temporal.Instant | Temporal.PlainDate,
) => new Events.DatasetReviewWasPublished({ datasetReviewId, publicationDate })

const unpublishedPreprintReviewImported = (preprintReviewId: Uuid.Uuid, club?: Uuid.Uuid) =>
  new Events.UnpublishedPreprintReviewImported({
    preprintReviewId,
    authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
    persona: 'public',
    otherAuthors: [],
    preprintId: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') }),
    license: 'CC-BY-4.0',
    useOfAi: { _tag: 'No' },
    competingInterests: { _tag: 'No' },
    content: { _tag: 'Full', text: html`<p>Hello</p>` },
    ...(club !== undefined ? { club } : {}),
  })

const preprintReviewWasPublished = (preprintReviewId: Uuid.Uuid, publicationDate: Temporal.Instant) =>
  new Events.PreprintReviewWasPublished({ preprintReviewId, publicationDate })

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')
const clubId = Uuid.Uuid('4f8076fc-2219-49fc-be5f-6682ca7cc009')
const otherClubId = Uuid.Uuid('998f32b4-ced9-49f8-8042-ce8fe41e62ec')
const datasetReviewId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], []],
  [
    'ignores a withdrawn preprint review with a UUID',
    [preprintReviewWasWithdrawn(Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'))],
    [],
  ],
  [
    "only the club's preprint reviews, newest first",
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z'), club: clubId }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z'), club: otherClubId }),
      preprintReviewImported({ id: 3, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
      preprintReviewImported({ id: 4, published: Temporal.PlainDate.from('2026-11-04'), club: clubId }),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: 4 }), _.ClubPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'without withdrawn preprint reviews',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z'), club: clubId }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z'), club: clubId }),
      preprintReviewWasWithdrawn(2),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'without preprint reviews with imported withdrawals',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z'), club: clubId }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z'), club: clubId }),
      preprintReviewWithdrawalImported(2),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'preprint and dataset reviews mixed by publication time',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z'), club: clubId }),
      datasetReviewWasAddedToAClub(datasetReviewId, clubId),
      datasetReviewWasPublished(datasetReviewId, Temporal.Instant.from('2026-11-02T09:00:00Z')),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-03T09:00:00Z'), club: clubId }),
    ],
    [
      _.ClubPrereviewId.PreprintReview({ id: 2 }),
      _.ClubPrereviewId.DatasetReview({ id: datasetReviewId }),
      _.ClubPrereviewId.PreprintReview({ id: 1 }),
    ],
  ],
  [
    'a preprint review added to the club',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewWasAddedToAClub(1, clubId),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: 1 })],
  ],
  [
    'ignores a preprint review with a UUID added to the club',
    [preprintReviewWasAddedToAClub(Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'), clubId)],
    [],
  ],
  [
    'a preprint review with a UUID in the club',
    [
      unpublishedPreprintReviewImported(preprintReviewId, clubId),
      preprintReviewWasPublished(preprintReviewId, Temporal.Instant.from('2026-11-01T09:00:00Z')),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: preprintReviewId })],
  ],
  [
    'a preprint review with a UUID that has not been published',
    [unpublishedPreprintReviewImported(preprintReviewId, clubId)],
    [],
  ],
  [
    'a preprint review with a UUID added to the club',
    [
      unpublishedPreprintReviewImported(preprintReviewId),
      preprintReviewWasPublished(preprintReviewId, Temporal.Instant.from('2026-11-01T09:00:00Z')),
      preprintReviewWasAddedToAClub(preprintReviewId, clubId),
    ],
    [_.ClubPrereviewId.PreprintReview({ id: preprintReviewId })],
  ],
  [
    'a preprint review with a UUID moved to another club',
    [
      unpublishedPreprintReviewImported(preprintReviewId, clubId),
      preprintReviewWasPublished(preprintReviewId, Temporal.Instant.from('2026-11-01T09:00:00Z')),
      preprintReviewWasAddedToAClub(preprintReviewId, otherClubId),
    ],
    [],
  ],
  [
    'without a withdrawn preprint review with a UUID',
    [
      unpublishedPreprintReviewImported(preprintReviewId, clubId),
      preprintReviewWasPublished(preprintReviewId, Temporal.Instant.from('2026-11-01T09:00:00Z')),
      preprintReviewWasWithdrawn(preprintReviewId),
    ],
    [],
  ],
  [
    'a preprint review added to another club',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewWasAddedToAClub(1, otherClubId),
    ],
    [],
  ],
  [
    'a preprint review moved to another club',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z'), club: clubId }),
      preprintReviewWasAddedToAClub(1, otherClubId),
    ],
    [],
  ],
  [
    'preprint reviews added to the club mixed with others by publication time',
    [
      preprintReviewImported({ id: 1, published: Temporal.Instant.from('2026-11-01T09:00:00Z') }),
      preprintReviewImported({ id: 2, published: Temporal.Instant.from('2026-11-02T09:00:00Z'), club: clubId }),
      preprintReviewImported({ id: 3, published: Temporal.Instant.from('2026-11-03T09:00:00Z') }),
      preprintReviewWasAddedToAClub(3, clubId),
      preprintReviewWasAddedToAClub(1, clubId),
    ],
    [
      _.ClubPrereviewId.PreprintReview({ id: 3 }),
      _.ClubPrereviewId.PreprintReview({ id: 2 }),
      _.ClubPrereviewId.PreprintReview({ id: 1 }),
    ],
  ],
  ['a dataset review that is not published', [datasetReviewWasAddedToAClub(datasetReviewId, clubId)], []],
  [
    'a dataset review in another club',
    [
      datasetReviewWasAddedToAClub(datasetReviewId, otherClubId),
      datasetReviewWasPublished(datasetReviewId, Temporal.Instant.from('2026-11-02T09:00:00Z')),
    ],
    [],
  ],
  [
    'a dataset review moved to another club',
    [
      datasetReviewWasAddedToAClub(datasetReviewId, clubId),
      datasetReviewWasAddedToAClub(datasetReviewId, otherClubId),
      datasetReviewWasPublished(datasetReviewId, Temporal.Instant.from('2026-11-02T09:00:00Z')),
    ],
    [],
  ],
])('%s', (_name, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListClubPrereviewIds

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, clubId)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
