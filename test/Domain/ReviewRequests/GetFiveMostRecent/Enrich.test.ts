import { Array, Effect, Layer, Option } from 'effect'
import { DatasetIsNotFound, DatasetIsUnavailable, Datasets } from '../../../../src/Domain/Datasets/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/Enrich.ts'
import { ListedReviewRequest } from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/ListRecentReviewRequests.ts'
import {
  RecentDatasetReviewRequest,
  RecentPreprintReviewRequest,
} from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/Types.ts'
import { getTopicField, getTopicSubfield } from '../../../../src/types/Topic.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.prop(
  'adds the preprint title and categories',
  [
    fc
      .record({
        id: fc.uuid(),
        published: fc.instant(),
        topics: fc.array(fc.topicId()),
        preprintId: fc.indeterminatePreprintId(),
      })
      .map(ListedReviewRequest.PreprintReviewRequest),
    fc.preprintTitle(),
  ],
  ([reviewRequest, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(reviewRequest)

      expect(actual).toStrictEqual(
        Option.some(
          new RecentPreprintReviewRequest({
            published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
            preprint,
            fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
            subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
          }),
        ),
      )
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }),
      ]),
    ),
)

it.effect.prop(
  'adds the dataset title and categories',
  [
    fc
      .record({
        id: fc.uuid(),
        published: fc.instant(),
        topics: fc.array(fc.topicId()),
        datasetId: fc.datasetId(),
      })
      .map(ListedReviewRequest.DatasetReviewRequest),
    fc.datasetTitle(),
  ],
  ([reviewRequest, dataset]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(reviewRequest)

      expect(actual).toStrictEqual(
        Option.some(
          new RecentDatasetReviewRequest({
            published: reviewRequest.published.toZonedDateTimeISO('UTC').toPlainDate(),
            dataset,
            fields: Array.dedupe(Array.map(reviewRequest.topics, getTopicField)),
            subfields: Array.dedupe(Array.map(reviewRequest.topics, getTopicSubfield)),
          }),
        ),
      )
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, { getDatasetTitle: () => Effect.succeed(dataset) }),
        Layer.mock(Preprints, {}),
      ]),
    ),
)

it.effect.prop(
  "when the preprint can't be loaded",
  [
    fc
      .record({
        id: fc.uuid(),
        published: fc.instant(),
        topics: fc.array(fc.topicId()),
        preprintId: fc.indeterminatePreprintId(),
      })
      .map(ListedReviewRequest.PreprintReviewRequest),
    fc
      .anything()
      .chain(cause => fc.constantFrom(new PreprintIsNotFound({ cause }), new PreprintIsUnavailable({ cause }))),
  ],
  ([reviewRequest, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(reviewRequest))

      expect(actual).toStrictEqual(error)
    }).pipe(Effect.provide([Layer.mock(Datasets, {}), Layer.mock(Preprints, { getPreprintTitle: () => error })])),
)

it.effect.prop(
  "when the dataset can't be loaded",
  [
    fc
      .record({
        id: fc.uuid(),
        published: fc.instant(),
        topics: fc.array(fc.topicId()),
        datasetId: fc.datasetId(),
      })
      .map(ListedReviewRequest.DatasetReviewRequest),
    fc
      .tuple(fc.datasetId(), fc.anything())
      .chain(([datasetId, cause]) =>
        fc.constantFrom(new DatasetIsNotFound({ datasetId, cause }), new DatasetIsUnavailable({ datasetId, cause })),
      ),
  ],
  ([reviewRequest, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(reviewRequest))

      expect(actual).toStrictEqual(error)
    }).pipe(Effect.provide([Layer.mock(Datasets, { getDatasetTitle: () => error }), Layer.mock(Preprints, {})])),
)

it.effect.prop(
  'leaves out a request for a preprint that has been withdrawn',
  [
    fc
      .record({
        id: fc.uuid(),
        published: fc.instant(),
        topics: fc.array(fc.topicId()),
        preprintId: fc.indeterminatePreprintId(),
      })
      .map(ListedReviewRequest.PreprintReviewRequest),
    fc.withdrawnPreprintTitle(),
  ],
  ([reviewRequest, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich(reviewRequest)

      expect(actual).toStrictEqual(Option.none())
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }),
      ]),
    ),
)
