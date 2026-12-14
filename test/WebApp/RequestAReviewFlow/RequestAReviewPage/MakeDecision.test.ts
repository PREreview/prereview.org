import { Array, Effect, Layer, Option, Predicate, Result, Tuple } from 'effect'
import { UrlParams } from 'effect/http'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import {
  BiorxivOrMedrxivPreprintId,
  BiorxivPreprintId,
  fromPreprintDoi,
  type IndeterminatePreprintId,
  MedrxivPreprintId,
  NotAPreprint,
  OsfOrLifecycleJournalPreprintId,
  OsfPreprintId,
  OsfPreprintsPreprintId,
  PreprintIsNotFound,
  PreprintIsUnavailable,
} from '../../../../src/Domain/Preprints/index.ts'
import { Doi, isDoi } from '../../../../src/types/Doi.ts'
import * as Handle from '../../../../src/types/Handle.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/RequestAReviewPage/MakeDecision.ts'
import * as RequestAReviewForm from '../../../../src/WebApp/RequestAReviewFlow/RequestAReviewPage/RequestAReviewForm.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('makeDecision', () => {
  describe('when the form has been submitted', () => {
    it.effect.prop(
      'when it is a dataset',
      [
        fc.oneof(
          fc.datasetId().map(id => Tuple.make(id.value.toString(), id)),
          fc.supportedDatasetUrl().map(([url, id]) => Tuple.make(url.href, id)),
        ),
      ],
      ([[value, expected]]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'BeginFlowForADataset', dataset: expected })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new Preprints.NotAPreprint({}) }),
            Layer.mock(Datasets.Datasets, { resolveDatasetId: Effect.succeed }),
          ]),
        ),
    )

    it.effect.prop(
      'when the dataset is not found',
      [
        fc.oneof(
          fc.datasetId().map(id => Tuple.make(id.value.toString(), id)),
          fc.supportedDatasetUrl().map(([url, id]) => Tuple.make(url.href, id)),
        ),
      ],
      ([[value, dataset]]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowUnknownDataset', dataset })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new Preprints.NotAPreprint({}) }),
            Layer.mock(Datasets.Datasets, {
              resolveDatasetId: datasetId => new Datasets.DatasetIsNotFound({ datasetId }),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when it is neither a preprint nor a dataset',
      [fc.datasetId().map(id => id.value.toString())],
      ([value]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowNotAPreprint' })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new Preprints.NotAPreprint({}) }),
            Layer.mock(Datasets.Datasets, { resolveDatasetId: datasetId => new Datasets.NotADataset({ datasetId }) }),
          ]),
        ),
    )

    it.effect.prop("when the dataset can't be loaded", [fc.datasetId().map(id => id.value.toString())], ([value]) =>
      Effect.gen(function* () {
        const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

        expect(actual).toStrictEqual({ _tag: 'ShowError' })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new Preprints.NotAPreprint({}) }),
          Layer.mock(Datasets.Datasets, {
            resolveDatasetId: datasetId => new Datasets.DatasetIsUnavailable({ datasetId }),
          }),
        ]),
      ),
    )

    it.effect.prop('when it could be a preprint or a dataset but is not found', [fc.zenodoDatasetId()], ([dataset]) =>
      Effect.gen(function* () {
        const actual = yield* _.makeDecision({
          body: UrlParams.fromInput({ whichPreprint: dataset.value }),
          method: 'POST',
        })

        expect(actual).toStrictEqual({ _tag: 'ShowUnknownPreprintOrDataset', dataset })
      }).pipe(
        Effect.provide([
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new PreprintIsNotFound({}) }),
          Layer.mock(Datasets.Datasets, {}),
        ]),
      ),
    )

    it.effect.prop(
      'when the form is valid',
      [
        fc.oneof(
          fc
            .preprintDoi()
            .map(doi =>
              Tuple.make<[string, Array.NonEmptyReadonlyArray<IndeterminatePreprintId>]>(
                doi.toString(),
                Array.of(fromPreprintDoi(doi)),
              ),
            ),
          fc.supportedPreprintUrl().map(([url, id]) => Tuple.make(url.href, id)),
        ),
        fc.preprintId(),
      ],
      ([[value, expected], preprintId]) =>
        Effect.gen(function* () {
          const resolvePreprintId = vi.fn<(typeof Preprints.Preprints.Service)['resolvePreprintId']>(() =>
            Effect.succeed(preprintId),
          )

          const actual = yield* Effect.provide(
            _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' }),
            [Layer.mock(Preprints.Preprints, { resolvePreprintId }), Layer.mock(Datasets.Datasets, {})],
          )

          expect(actual).toStrictEqual({ _tag: 'BeginFlow', preprint: preprintId })
          expect(resolvePreprintId).toHaveBeenCalledWith(...expected)
        }),
      {
        fastCheck: {
          examples: [
            [
              [
                'https://doi.org/10.1101/2021.06.18.21258689', // doi.org URL
                [new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') })],
              ],
              new MedrxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') }),
            ],
            [
              [
                ' https://doi.org/10.1101/2021.06.18.21258689 ', // doi.org URL with whitespace
                [new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') })],
              ],
              new MedrxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') }),
            ],
            [
              [
                'https://www.biorxiv.org/content/10.1101/2021.06.18.21258689', // biorxiv.org URL
                [new BiorxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') })],
              ],
              new BiorxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') }),
            ],
            [
              [
                ' http://www.biorxiv.org/content/10.1101/2021.06.18.21258689 ', // biorxiv.org URL with whitespace
                [new BiorxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') })],
              ],
              new BiorxivPreprintId({ value: Doi('10.1101/2021.06.18.21258689') }),
            ],
            [
              [
                'https://osf.io/eq8bk/', // ambigious URL
                [
                  new OsfOrLifecycleJournalPreprintId({ value: Doi('10.17605/osf.io/eq8bk') }),
                  new OsfPreprintsPreprintId({ value: Doi('10.31219/osf.io/eq8bk') }),
                ],
              ],
              new OsfPreprintId({ value: Doi('10.17605/osf.io/eq8bk') }),
            ],
          ],
        },
      },
    )

    it.effect.prop(
      'when the preprint is not found',
      [
        fc.oneof(
          fc
            .indeterminatePreprintIdWithDoi()
            .filter(id => !Datasets.isDatasetDoi(id.value))
            .map(id => Tuple.make(id.value, Array.of(id))),
          fc
            .supportedPreprintUrl()
            .filter(([url]) => Option.isNone(Datasets.fromUrl(url)))
            .map(([url, id]) => Tuple.make(url.href, id)),
        ),
      ],
      ([[value, preprint]]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({
            _tag: 'ShowUnknownPreprint',
            preprint: expect.objectContaining({ value: preprint[0].value }),
          })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new PreprintIsNotFound({}) }),
            Layer.mock(Datasets.Datasets, {}),
          ]),
        ),
    )

    it.effect.prop(
      'when it is not a preprint',
      [
        fc.oneof(
          fc
            .indeterminatePreprintIdWithDoi()
            .map(id => id.value)
            .filter(Predicate.not(Datasets.isDatasetDoi)),
          fc.supportedPreprintUrl().map(([url]) => url.href),
        ),
      ],
      value =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowNotAPreprint' })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new NotAPreprint({}) }),
            Layer.mock(Datasets.Datasets, {}),
          ]),
        ),
    )

    it.effect.prop(
      "when the preprint can't be loaded",
      [
        fc.oneof(
          fc.preprintDoi(),
          fc.supportedPreprintUrl().map(([url]) => url.href),
        ),
      ],
      value =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowError' })
        }).pipe(
          Effect.provide([
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new PreprintIsUnavailable({}) }),
            Layer.mock(Datasets.Datasets, {}),
          ]),
        ),
    )

    it.effect.prop(
      'when it is a Ktisis handle',
      [
        fc
          .ktisisPreprintId()
          .chain(id =>
            fc.tuple(
              fc.constantFrom(id.value, `hdl:${id.value}`, `info:hdl/${id.value}`, Handle.toUrl(id.value).href),
              fc.constant(id),
            ),
          ),
        fc.preprintId(),
      ],
      ([[value, expected], resolved]) =>
        Effect.gen(function* () {
          const resolvePreprintId = vi.fn<(typeof Preprints.Preprints.Service)['resolvePreprintId']>(() =>
            Effect.succeed(resolved),
          )

          const actual = yield* _.makeDecision({
            body: UrlParams.fromInput({ whichPreprint: value }),
            method: 'POST',
          }).pipe(
            Effect.provide([Layer.mock(Preprints.Preprints, { resolvePreprintId }), Layer.mock(Datasets.Datasets, {})]),
          )

          expect(actual).toStrictEqual({ _tag: 'BeginFlow', preprint: resolved })
          expect(resolvePreprintId).toHaveBeenCalledWith(expected)
        }),
    )

    it.effect.prop(
      'when it is not a supported handle',
      [
        fc
          .handle(fc.handlePrefix())
          .filter(handle => !Handle.hasPrefix('20.500.14279')(handle) && !isDoi(handle))
          .chain(handle => fc.constantFrom(handle, `hdl:${handle}`, `info:hdl/${handle}`, Handle.toUrl(handle).href)),
      ],
      ([value]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowUnsupportedHandle' })
        }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
    )

    it.effect.prop('when it is not a supported DOI', [fc.nonPreprintOrDatasetDoi()], ([value]) =>
      Effect.gen(function* () {
        const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

        expect(actual).toStrictEqual({ _tag: 'ShowUnsupportedDoi' })
      }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
    )

    it.effect.prop(
      'when it is not a supported URL',
      [
        fc
          .nonPreprintUrl()
          .filter(url => Option.isNone(Datasets.fromUrl(url)))
          .map(url => url.href),
      ],
      ([value]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint: value }), method: 'POST' })

          expect(actual).toStrictEqual({ _tag: 'ShowUnsupportedUrl' })
        }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
    )

    it.effect.prop(
      'when the form is invalid',
      [
        fc
          .nonEmptyString()
          .filter(string => !string.startsWith('10.') && !URL.canParse(string) && !string.includes('/')),
      ],
      ([whichPreprint]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body: UrlParams.fromInput({ whichPreprint }), method: 'POST' })

          expect(actual).toStrictEqual({
            _tag: 'ShowFormWithErrors',
            form: new RequestAReviewForm.InvalidForm({
              whichPreprint: Result.fail(new RequestAReviewForm.Invalid({ value: whichPreprint })),
            }),
          })
        }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
    )

    it.effect.prop(
      'when the form is empty',
      [
        fc.oneof(
          fc.urlParams().filter(urlParams => Option.isNone(UrlParams.getFirst(urlParams, 'whichPreprint'))),
          fc.urlParams(fc.record({ whichPreprint: fc.string({ unit: fc.whiteSpaceCharacter() }) })),
        ),
      ],
      ([body]) =>
        Effect.gen(function* () {
          const actual = yield* _.makeDecision({ body, method: 'POST' })

          expect(actual).toStrictEqual({
            _tag: 'ShowFormWithErrors',
            form: new RequestAReviewForm.InvalidForm({
              whichPreprint: Result.fail(new RequestAReviewForm.Missing()),
            }),
          })
        }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
    )
  })

  it.effect.prop(
    'when the form needs submitting',
    [fc.urlParams(), fc.string().filter(method => method !== 'POST')],
    ([body, method]) =>
      Effect.gen(function* () {
        const actual = yield* _.makeDecision({ body, method })

        expect(actual).toStrictEqual({ _tag: 'ShowEmptyForm' })
      }).pipe(Effect.provide([Layer.mock(Preprints.Preprints, {}), Layer.mock(Datasets.Datasets, {})])),
  )
})
