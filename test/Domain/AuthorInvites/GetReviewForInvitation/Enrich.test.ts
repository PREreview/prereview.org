import { Effect, Layer, Option, Struct } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/GetReviewForInvitation/Enrich.ts'
import {
  DatasetReviewHasNotBeenPublished,
  DatasetReviewQueries,
  PublishedDatasetReview,
} from '../../../../src/Domain/DatasetReviews/index.ts'
import {
  AvailablePreprint,
  PreprintReviews,
  PrereviewIsNotFound,
  PublishedPreprintReview,
} from '../../../../src/Domain/PreprintReviews/index.ts'
import { BiorxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.prop('for a dataset review', [fc.uuid(), datasetReview()], ([id, review]) =>
  Effect.gen(function* () {
    const actual = yield* _.Enrich({ type: 'dataset', id })

    expect(actual).toStrictEqual(review)
  }).pipe(
    Effect.provide([
      Layer.mock(DatasetReviewQueries, { getPublishedDatasetReview: () => Effect.succeed(review) }),
      Layer.mock(PreprintReviews, {}),
    ]),
  ),
)

it.effect.prop("when the dataset review can't be loaded", [fc.uuid()], ([id]) =>
  Effect.gen(function* () {
    const actual = yield* Effect.flip(_.Enrich({ type: 'dataset', id }))

    expect(actual).toStrictEqual(new DatasetReviewHasNotBeenPublished({}))
  }).pipe(
    Effect.provide([
      Layer.mock(DatasetReviewQueries, {
        getPublishedDatasetReview: () => new DatasetReviewHasNotBeenPublished({}),
      }),
      Layer.mock(PreprintReviews, {}),
    ]),
  ),
)

it.effect.prop('for a preprint review', [fc.integer()], ([id]) =>
  Effect.gen(function* () {
    const actual = yield* _.Enrich({ type: 'preprint', id })

    expect(actual).toStrictEqual(preprintReview)
  }).pipe(
    Effect.provide([
      Layer.mock(DatasetReviewQueries, {}),
      Layer.mock(PreprintReviews, { getPublishedPreprintReview: () => Effect.succeed(preprintReview) }),
    ]),
  ),
)

it.effect.prop("when the preprint review can't be loaded", [fc.integer()], ([id]) =>
  Effect.gen(function* () {
    const actual = yield* Effect.flip(_.Enrich({ type: 'preprint', id }))

    expect(actual).toStrictEqual(new PrereviewIsNotFound())
  }).pipe(
    Effect.provide([
      Layer.mock(DatasetReviewQueries, {}),
      Layer.mock(PreprintReviews, { getPublishedPreprintReview: () => new PrereviewIsNotFound() }),
    ]),
  ),
)

function datasetReview() {
  return fc.tuple(fc.publishedDatasetReview(), fc.publicPersona(), fc.dataset()).map(
    ([review, author, dataset]) =>
      new PublishedDatasetReview({
        ...Struct.omit(review, ['clubId']),
        author,
        otherAuthors: [],
        anonymousAuthors: 0,
        club: Option.none(),
        dataset,
      }),
  )
}

const preprintReview = new PublishedPreprintReview({
  authors: {
    named: [new PublicPersona({ name: Option.some(Name('Josiah Carberry')), orcidId: OrcidId('0000-0002-1825-0097') })],
    anonymous: 0,
  },
  competingInterests: { _tag: 'NotAnswered' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  doi: Doi('10.5281/zenodo.12345'),
  id: 12345,
  license: 'CC-BY-4.0',
  live: false,
  preprint: new AvailablePreprint({
    id: new BiorxivPreprintId({ value: Doi('10.1101/abcde') }),
    language: 'en',
    title: html`A preprint`,
    url: new URL('https://www.biorxiv.org/content/10.1101/abcde'),
  }),
  published: Temporal.PlainDate.from('2026-11-10'),
  requested: false,
  topics: [],
  useOfAi: { _tag: 'NotAnswered' },
})
