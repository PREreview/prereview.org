import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/RequestAReviewFlow/RequestAReviewOfThisDatasetPage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('RequestAReviewOfThisDatasetPage', () => {
  it.effect.prop(
    'when the dataset is found',
    [fc.datasetId(), fc.option(fc.user(), { nil: undefined }), fc.datasetTitle(), fc.supportedLocale()],
    ([datasetId, user, dataset, locale]) =>
      Effect.gen(function* () {
        const getDatasetTitle = vi.fn<(typeof Datasets.Datasets.Service)['getDatasetTitle']>(() =>
          Effect.succeed(dataset),
        )

        const actual = yield* Effect.provide(
          _.RequestAReviewOfThisDatasetPage({ datasetId }),
          Layer.mock(Datasets.Datasets, { getDatasetTitle }),
        )

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          canonical: Routes.RequestAReviewOfThisDataset.href({ datasetId: dataset.id }),
          status: StatusCodes.OK,
          title: expect.anything(),
          nav: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
          allowRobots: false,
        })
        expect(getDatasetTitle).toHaveBeenCalledWith(datasetId)
      }).pipe(Effect.provide([user ? Layer.succeed(LoggedInUser, user) : Layer.empty, Layer.succeed(Locale, locale)])),
  )

  it.effect.prop(
    "when the dataset doesn't exist",
    [fc.datasetId(), fc.option(fc.user(), { nil: undefined }), fc.supportedLocale()],
    ([datasetId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.RequestAReviewOfThisDatasetPage({ datasetId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.NotFound })
      }).pipe(
        Effect.provide([
          user ? Layer.succeed(LoggedInUser, user) : Layer.empty,
          Layer.succeed(Locale, locale),
          Layer.mock(Datasets.Datasets, { getDatasetTitle: () => new Datasets.DatasetIsNotFound({ datasetId }) }),
        ]),
      ),
  )

  it.effect.prop(
    "when the dataset can't be loaded",
    [fc.datasetId(), fc.option(fc.user(), { nil: undefined }), fc.supportedLocale()],
    ([datasetId, user, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.RequestAReviewOfThisDatasetPage({ datasetId })

        expect(actual).toMatchObject({ _tag: 'PageResponse', status: StatusCodes.ServiceUnavailable })
      }).pipe(
        Effect.provide([
          user ? Layer.succeed(LoggedInUser, user) : Layer.empty,
          Layer.succeed(Locale, locale),
          Layer.mock(Datasets.Datasets, { getDatasetTitle: () => new Datasets.DatasetIsUnavailable({ datasetId }) }),
        ]),
      ),
  )
})
