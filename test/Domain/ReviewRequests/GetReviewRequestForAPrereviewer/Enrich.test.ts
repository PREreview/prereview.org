import { Effect, Layer } from 'effect'
import { DatasetIsNotFound, DatasetIsUnavailable, Datasets } from '../../../../src/Domain/Datasets/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestForAPrereviewer/Enrich.ts'
import {
  DatasetReviewRequest,
  PreprintReviewRequest,
} from '../../../../src/Domain/ReviewRequests/GetReviewRequestForAPrereviewer/Query.ts'
import {
  DatasetReviewRequestForAPrereviewer,
  PreprintReviewRequestForAPrereviewer,
} from '../../../../src/Domain/ReviewRequests/GetReviewRequestForAPrereviewer/Types.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

const preprintReviewRequest = () =>
  fc
    .record({
      preprintId: fc.indeterminatePreprintId(),
      persona: fc.maybe(fc.constantFrom('public', 'pseudonym')),
      published: fc.boolean(),
    })
    .map(PreprintReviewRequest)

const datasetReviewRequest = () =>
  fc
    .record({
      datasetId: fc.datasetId(),
      persona: fc.maybe(fc.constantFrom('public', 'pseudonym')),
      published: fc.boolean(),
    })
    .map(DatasetReviewRequest)

it.effect.prop('adds the preprint title', [preprintReviewRequest(), fc.preprintTitle()], ([reviewRequest, preprint]) =>
  Effect.gen(function* () {
    const actual = yield* _.Enrich(reviewRequest)

    expect(actual).toStrictEqual(
      new PreprintReviewRequestForAPrereviewer({
        preprint,
        persona: reviewRequest.persona,
        published: reviewRequest.published,
      }),
    )
  }).pipe(
    Effect.provide([
      Layer.mock(Datasets, {}),
      Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }),
    ]),
  ),
)

it.effect.prop('adds the dataset title', [datasetReviewRequest(), fc.datasetTitle()], ([reviewRequest, dataset]) =>
  Effect.gen(function* () {
    const actual = yield* _.Enrich(reviewRequest)

    expect(actual).toStrictEqual(
      new DatasetReviewRequestForAPrereviewer({
        dataset,
        persona: reviewRequest.persona,
        published: reviewRequest.published,
      }),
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
    preprintReviewRequest(),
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
    datasetReviewRequest(),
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
