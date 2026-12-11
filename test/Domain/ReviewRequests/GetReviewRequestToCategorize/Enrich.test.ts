import { Effect, Layer } from 'effect'
import {
  type DatasetId,
  DatasetIsNotFound,
  DatasetIsUnavailable,
  Datasets,
} from '../../../../src/Domain/Datasets/index.ts'
import {
  PreprintIsNotFound,
  PreprintIsUnavailable,
  Preprints,
  PreprintTitle,
  WithdrawnPreprintTitle,
} from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestToCategorize/Enrich.ts'
import * as fc from '../../../fc.ts'
import { expect, it } from '../../../vitest.ts'

it.effect.prop(
  'adds the preprint title',
  [fc.indeterminatePreprintId(), fc.preprintTitle()],
  ([preprintId, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId })

      expect(actual).toStrictEqual({ subject: preprint })
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(preprint) }),
      ]),
    ),
)

it.effect.prop(
  "when the preprint can't be loaded",
  [
    fc.indeterminatePreprintId(),
    fc
      .anything()
      .chain(cause => fc.constantFrom(new PreprintIsNotFound({ cause }), new PreprintIsUnavailable({ cause }))),
  ],
  ([preprintId, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId }))

      expect(actual).toStrictEqual(error)
    }).pipe(Effect.provide([Layer.mock(Datasets, {}), Layer.mock(Preprints, { getPreprintTitle: () => error })])),
)

it.effect.prop('adds the dataset title', [fc.datasetId(), fc.datasetTitle()], ([datasetId, dataset]) =>
  Effect.gen(function* () {
    const actual = yield* _.Enrich({ _tag: 'ReviewRequestForADatasetToCategorize', datasetId })

    expect(actual).toStrictEqual({ subject: dataset })
  }).pipe(
    Effect.provide([
      Layer.mock(Datasets, { getDatasetTitle: () => Effect.succeed(dataset) }),
      Layer.mock(Preprints, {}),
    ]),
  ),
)

it.effect.prop(
  "when the dataset can't be loaded",
  [
    fc.datasetId(),
    fc.anything().chain(cause =>
      fc.constantFrom(
        (datasetId: DatasetId) => new DatasetIsNotFound({ cause, datasetId }),
        (datasetId: DatasetId) => new DatasetIsUnavailable({ cause, datasetId }),
      ),
    ),
  ],
  ([datasetId, makeError]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich({ _tag: 'ReviewRequestForADatasetToCategorize', datasetId }))

      expect(actual).toStrictEqual(makeError(datasetId))
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, { getDatasetTitle: datasetId => Effect.fail(makeError(datasetId)) }),
        Layer.mock(Preprints, {}),
      ]),
    ),
)

it.effect.prop(
  'uses the title that survives of a withdrawn preprint',
  [fc.indeterminatePreprintId(), fc.preprintId(), fc.record({ language: fc.languageCode(), text: fc.html() })],
  ([details, id, title]) =>
    Effect.gen(function* () {
      const preprint = WithdrawnPreprintTitle({ id, title })

      const actual = yield* _.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId: details })

      expect(actual).toStrictEqual({
        subject: PreprintTitle({ id: preprint.id, language: title.language, title: title.text }),
      })
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(WithdrawnPreprintTitle({ id, title })) }),
      ]),
    ),
)

it.effect.prop(
  "when a withdrawn preprint's title hasn't survived",
  [fc.indeterminatePreprintId(), fc.preprintId()],
  ([details, id]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(
        _.Enrich({ _tag: 'ReviewRequestForAPreprintToCategorize', preprintId: details }),
      )

      expect(actual._tag).toStrictEqual('ReviewRequestCannotBeCategorized')
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprintTitle: () => Effect.succeed(WithdrawnPreprintTitle({ id })) }),
      ]),
    ),
)
