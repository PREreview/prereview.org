import { Effect, Layer } from 'effect'
import {
  type DatasetId,
  DatasetIsNotFound,
  DatasetIsUnavailable,
  Datasets,
} from '../../../../src/Domain/Datasets/index.ts'
import { PreprintIsNotFound, PreprintIsUnavailable, Preprints } from '../../../../src/Domain/Preprints/index.ts'
import { getPersonaName, Prereviewers, UnableToGetPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestToShareOnTheCommunitySlack/Enrich.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('requested by a PREreviewer', () => {
  it.effect.prop(
    'with a public persona',
    [
      fc.reviewRequestForAPreprintToShareOnTheCommunitySlackDetails({
        author: fc.prereviewerAuthor({ persona: 'public' }),
      }),
      fc.publicPersona(),
      fc.preprint(),
    ],
    ([details, persona, preprint]) =>
      Effect.gen(function* () {
        const actual = yield* _.Enrich(details)

        expect(actual).toStrictEqual({
          _tag: 'ReviewRequestForAPreprintToShare',
          author: getPersonaName(persona),
          preprint,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets, {}),
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(Prereviewers, { getPublicPersona: () => Effect.succeed(persona) }),
        ]),
      ),
  )

  it.effect.prop(
    'with a pseudonym persona',
    [
      fc.reviewRequestForAPreprintToShareOnTheCommunitySlackDetails({
        author: fc.prereviewerAuthor({ persona: 'pseudonym' }),
      }),
      fc.pseudonymPersona(),
      fc.preprint(),
    ],
    ([details, persona, preprint]) =>
      Effect.gen(function* () {
        const actual = yield* _.Enrich(details)

        expect(actual).toStrictEqual({
          _tag: 'ReviewRequestForAPreprintToShare',
          author: getPersonaName(persona),
          preprint,
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets, {}),
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(Prereviewers, { getPseudonymPersona: () => Effect.succeed(persona) }),
        ]),
      ),
  )

  it.effect.prop(
    "when the persona can't be loaded",
    [
      fc.reviewRequestForAPreprintToShareOnTheCommunitySlackDetails({ author: fc.prereviewerAuthor() }),
      fc.preprint(),
      fc.anything().map(cause => new UnableToGetPersona({ cause })),
    ],
    ([details, preprint, error]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.Enrich(details))

        expect(actual).toStrictEqual(error)
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets, {}),
          Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
          Layer.mock(Prereviewers, { getPublicPersona: () => error, getPseudonymPersona: () => error }),
        ]),
      ),
  )
})

it.effect.prop(
  'received from elsewhere',
  [fc.requesterAuthor(), fc.indeterminatePreprintId(), fc.preprint()],
  ([author, preprintId, preprint]) =>
    Effect.gen(function* () {
      const actual = yield* _.Enrich({ _tag: 'ReviewRequestForAPreprintToShare', author, preprintId })

      expect(actual).toStrictEqual({ _tag: 'ReviewRequestForAPreprintToShare', author: author.name, preprint })
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprint: () => Effect.succeed(preprint) }),
        Layer.mock(Prereviewers, {}),
      ]),
    ),
)

it.effect.prop(
  "when the preprint can't be loaded",
  [
    fc.reviewRequestForAPreprintToShareOnTheCommunitySlackDetails({ author: fc.requesterAuthor() }),
    fc
      .anything()
      .chain(cause => fc.constantFrom(new PreprintIsNotFound({ cause }), new PreprintIsUnavailable({ cause }))),
  ],
  ([details, error]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.flip(_.Enrich(details))

      expect(actual).toStrictEqual(error)
    }).pipe(
      Effect.provide([
        Layer.mock(Datasets, {}),
        Layer.mock(Preprints, { getPreprint: () => error }),
        Layer.mock(Prereviewers, {}),
      ]),
    ),
)

describe('for a dataset', () => {
  it.effect.prop(
    'adds the dataset',
    [fc.requesterAuthor(), fc.datasetId(), fc.dataset()],
    ([author, datasetId, dataset]) =>
      Effect.gen(function* () {
        const actual = yield* _.Enrich({ _tag: 'ReviewRequestForADatasetToShare', author, datasetId })

        expect(actual).toStrictEqual({ _tag: 'ReviewRequestForADatasetToShare', author: author.name, dataset })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets, { getDataset: () => Effect.succeed(dataset) }),
          Layer.mock(Preprints, {}),
          Layer.mock(Prereviewers, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when the dataset can't be loaded",
    [
      fc.reviewRequestForADatasetToShareOnTheCommunitySlackDetails(),
      fc.anything().chain(cause =>
        fc.constantFrom(
          (datasetId: DatasetId) => new DatasetIsNotFound({ cause, datasetId }),
          (datasetId: DatasetId) => new DatasetIsUnavailable({ cause, datasetId }),
        ),
      ),
    ],
    ([details, makeError]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.Enrich(details))

        expect(actual).toStrictEqual(makeError(details.datasetId))
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets, { getDataset: datasetId => Effect.fail(makeError(datasetId)) }),
          Layer.mock(Preprints, {}),
          Layer.mock(Prereviewers, {}),
        ]),
      ),
  )
})
