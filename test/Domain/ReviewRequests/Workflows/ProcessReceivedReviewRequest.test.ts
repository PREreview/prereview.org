import { Effect, Layer, pipe, Result } from 'effect'
import { TestClock } from 'effect/testing'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Workflows/ProcessReceivedReviewRequest.ts'
import { UnableToHandleCommand } from '../../../../src/EventSourcing/Commands.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('ProcessReceivedReviewRequest', () => {
  describe('when the preprint can be found', () => {
    it.effect.prop(
      'when the command can be completed',
      [fc.uuid(), fc.receivedReviewRequestForAPreprint(), fc.instant(), fc.preprintId()],
      ([reviewRequestId, reviewRequest, acceptedAt, preprint]) =>
        Effect.gen(function* () {
          const acceptReviewRequest = vi.fn<
            (typeof ReviewRequests.ReviewRequestCommands.Service)['acceptReviewRequest']
          >(() => Effect.void)

          yield* TestClock.setTime(acceptedAt.epochMilliseconds)

          const actual = yield* pipe(
            _.ProcessReceivedReviewRequest(reviewRequestId),
            Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { acceptReviewRequest })),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(acceptReviewRequest).toHaveBeenCalledWith({ acceptedAt, reviewRequestId: reviewRequest.id })
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {}),
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => Effect.succeed(preprint) }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.receivedReviewRequestForAPreprint(),
        fc.preprintId(),
        fc.anything().map(cause => new UnableToHandleCommand({ cause })),
      ],
      ([reviewRequestId, reviewRequest, preprint, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(
            Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
          )
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {}),
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => Effect.succeed(preprint) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {
              acceptReviewRequest: () => error,
            }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the review request has been withdrawn',
      [
        fc.uuid(),
        fc.receivedReviewRequestForAPreprint(),
        fc.preprintId(),
        fc.anything().map(cause => new ReviewRequests.ReviewRequestHasBeenWithdrawn({ cause })),
      ],
      ([reviewRequestId, reviewRequest, preprint, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {}),
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => Effect.succeed(preprint) }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {
              acceptReviewRequest: () => error,
            }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )
  })

  describe('when it is not a preprint', () => {
    it.effect.prop(
      'when the command can be completed',
      [
        fc.uuid(),
        fc.receivedReviewRequestForAPreprint(),
        fc.instant(),
        fc.anything().map(cause => new Preprints.NotAPreprint({ cause })),
      ],
      ([reviewRequestId, reviewRequest, rejectedAt, preprintError]) =>
        Effect.gen(function* () {
          const rejectReviewRequest = vi.fn<
            (typeof ReviewRequests.ReviewRequestCommands.Service)['rejectReviewRequest']
          >(() => Effect.void)

          yield* TestClock.setTime(rejectedAt.epochMilliseconds)

          const actual = yield* pipe(
            _.ProcessReceivedReviewRequest(reviewRequestId),
            Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { rejectReviewRequest })),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(rejectReviewRequest).toHaveBeenCalledWith({
            rejectedAt,
            reviewRequestId: reviewRequest.id,
            reason: 'not-a-preprint',
          })
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {}),
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintError }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.receivedReviewRequestForAPreprint(),
        fc.anything().map(cause => new Preprints.NotAPreprint({ cause })),
        fc.anything().map(cause => new UnableToHandleCommand({ cause })),
      ],
      ([reviewRequestId, reviewRequest, preprintError, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(
            Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
          )
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {}),
            Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintError }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {
              rejectReviewRequest: () => error,
            }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the preprint can't be found",
    [
      fc.uuid(),
      fc.receivedReviewRequestForAPreprint(),
      fc.anything().map(cause => new Preprints.PreprintIsNotFound({ cause })),
    ],
    ([reviewRequestId, reviewRequest, preprintError]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(preprintError))
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {}),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintError }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the preprint can't be loaded",
    [
      fc.uuid(),
      fc.receivedReviewRequestForAPreprint(),
      fc.anything().map(cause => new Preprints.PreprintIsUnavailable({ cause })),
    ],
    ([reviewRequestId, reviewRequest, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(
          Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
        )
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {}),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => error }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  describe('when the dataset can be found', () => {
    it.effect.prop(
      'when the command can be completed',
      [fc.uuid(), fc.receivedReviewRequestForADataset(), fc.instant(), fc.datasetId()],
      ([reviewRequestId, reviewRequest, acceptedAt, datasetId]) =>
        Effect.gen(function* () {
          const acceptReviewRequest = vi.fn<
            (typeof ReviewRequests.ReviewRequestCommands.Service)['acceptReviewRequest']
          >(() => Effect.void)

          yield* TestClock.setTime(acceptedAt.epochMilliseconds)

          const actual = yield* pipe(
            _.ProcessReceivedReviewRequest(reviewRequestId),
            Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { acceptReviewRequest })),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(acceptReviewRequest).toHaveBeenCalledWith({ acceptedAt, reviewRequestId: reviewRequest.id })
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, { resolveDatasetId: () => Effect.succeed(datasetId) }),
            Layer.mock(Preprints.Preprints, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.receivedReviewRequestForADataset(),
        fc.datasetId(),
        fc.anything().map(cause => new UnableToHandleCommand({ cause })),
      ],
      ([reviewRequestId, reviewRequest, datasetId, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(
            Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
          )
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, { resolveDatasetId: () => Effect.succeed(datasetId) }),
            Layer.mock(Preprints.Preprints, {}),
            Layer.mock(ReviewRequests.ReviewRequestCommands, { acceptReviewRequest: () => error }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'when the review request has been withdrawn',
      [
        fc.uuid(),
        fc.receivedReviewRequestForADataset(),
        fc.datasetId(),
        fc.anything().map(cause => new ReviewRequests.ReviewRequestHasBeenWithdrawn({ cause })),
      ],
      ([reviewRequestId, reviewRequest, datasetId, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, { resolveDatasetId: () => Effect.succeed(datasetId) }),
            Layer.mock(Preprints.Preprints, {}),
            Layer.mock(ReviewRequests.ReviewRequestCommands, { acceptReviewRequest: () => error }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )
  })

  describe('when it is not a dataset', () => {
    it.effect.prop(
      'when the command can be completed',
      [fc.uuid(), fc.receivedReviewRequestForADataset(), fc.instant(), fc.anything()],
      ([reviewRequestId, reviewRequest, rejectedAt, cause]) =>
        Effect.gen(function* () {
          const rejectReviewRequest = vi.fn<
            (typeof ReviewRequests.ReviewRequestCommands.Service)['rejectReviewRequest']
          >(() => Effect.void)

          yield* TestClock.setTime(rejectedAt.epochMilliseconds)

          const actual = yield* pipe(
            _.ProcessReceivedReviewRequest(reviewRequestId),
            Effect.provide(Layer.mock(ReviewRequests.ReviewRequestCommands, { rejectReviewRequest })),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(rejectReviewRequest).toHaveBeenCalledWith({
            rejectedAt,
            reviewRequestId: reviewRequest.id,
            reason: 'not-a-dataset',
          })
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {
              resolveDatasetId: datasetId => new Datasets.NotADataset({ cause, datasetId }),
            }),
            Layer.mock(Preprints.Preprints, {}),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.receivedReviewRequestForADataset(),
        fc.anything(),
        fc.anything().map(cause => new UnableToHandleCommand({ cause })),
      ],
      ([reviewRequestId, reviewRequest, cause, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(
            Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
          )
        }).pipe(
          Effect.provide([
            Layer.mock(Datasets.Datasets, {
              resolveDatasetId: datasetId => new Datasets.NotADataset({ cause, datasetId }),
            }),
            Layer.mock(Preprints.Preprints, {}),
            Layer.mock(ReviewRequests.ReviewRequestCommands, { rejectReviewRequest: () => error }),
            Layer.mock(ReviewRequests.ReviewRequestQueries, {
              getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the dataset can't be found",
    [fc.uuid(), fc.receivedReviewRequestForADataset(), fc.anything()],
    ([reviewRequestId, reviewRequest, cause]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(
          Result.fail(new Datasets.DatasetIsNotFound({ cause, datasetId: reviewRequest.datasetId })),
        )
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {
            resolveDatasetId: datasetId => new Datasets.DatasetIsNotFound({ cause, datasetId }),
          }),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the dataset can't be loaded",
    [fc.uuid(), fc.receivedReviewRequestForADataset(), fc.anything()],
    ([reviewRequestId, reviewRequest, cause]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(
          Result.fail(
            new ReviewRequests.FailedToProcessReceivedReviewRequest({
              cause: new Datasets.DatasetIsUnavailable({ cause, datasetId: reviewRequest.datasetId }),
            }),
          ),
        )
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {
            resolveDatasetId: datasetId => new Datasets.DatasetIsUnavailable({ cause, datasetId }),
          }),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the review request can't be loaded",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new ReviewRequests.ReviewRequestHasBeenAccepted({ cause }),
            new ReviewRequests.ReviewRequestHasBeenRejected({ cause }),
            new ReviewRequests.UnknownReviewRequest({ cause }),
            new Queries.UnableToQuery({ cause }),
          ),
        ),
    ],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({})))
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {}),
          Layer.mock(Preprints.Preprints, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, { getReceivedReviewRequest: () => error }),
        ]),
      ),
  )
})
