import { Effect, Layer, Option, pipe, Result, Tuple } from 'effect'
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
  it.effect.prop(
    'when it is a preprint',
    [fc.uuid(), fc.receivedReviewRequest({ subject: fc.preprintDoi() }), fc.instant(), fc.preprintId()],
    ([reviewRequestId, reviewRequest, acceptedAt, preprint]) =>
      Effect.gen(function* () {
        const recognizeReviewRequestSubject = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['recognizeReviewRequestSubject']
        >(() => Effect.void)
        const acceptReviewRequest = vi.fn<(typeof ReviewRequests.ReviewRequests.Service)['acceptReviewRequest']>(
          () => Effect.void,
        )

        yield* TestClock.setTime(acceptedAt.epochMilliseconds)

        const actual = yield* pipe(
          _.ProcessReceivedReviewRequest(reviewRequestId),
          Effect.provide([
            Layer.mock(ReviewRequests.ReviewRequests, { recognizeReviewRequestSubject, acceptReviewRequest }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          ]),
          Effect.result,
        )

        expect(actual).toStrictEqual(Result.void)
        expect(recognizeReviewRequestSubject).toHaveBeenCalledWith({
          reviewRequestId: reviewRequest.id,
          subject: { type: 'preprint', id: Option.getOrThrow(Preprints.parsePreprintDoi(reviewRequest.subject)) },
        })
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
    'when it is a dataset',
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.datasetDoi() }),
      fc.instant(),
      fc.datasetId(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(new Preprints.NotAPreprint({ cause }), new Preprints.PreprintIsNotFound({ cause })),
        ),
    ],
    ([reviewRequestId, reviewRequest, acceptedAt, dataset, preprintError]) =>
      Effect.gen(function* () {
        const recognizeReviewRequestSubject = vi.fn<
          (typeof ReviewRequests.ReviewRequests.Service)['recognizeReviewRequestSubject']
        >(() => Effect.void)
        const acceptReviewRequest = vi.fn<(typeof ReviewRequests.ReviewRequests.Service)['acceptReviewRequest']>(
          () => Effect.void,
        )

        yield* TestClock.setTime(acceptedAt.epochMilliseconds)

        const actual = yield* pipe(
          _.ProcessReceivedReviewRequest(reviewRequestId),
          Effect.provide([
            Layer.mock(ReviewRequests.ReviewRequests, { recognizeReviewRequestSubject, acceptReviewRequest }),
            Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          ]),
          Effect.result,
        )

        expect(actual).toStrictEqual(Result.void)
        expect(recognizeReviewRequestSubject).toHaveBeenCalledWith({
          reviewRequestId: reviewRequest.id,
          subject: { type: 'dataset', id: Option.getOrThrow(Datasets.parseDatasetDoi(reviewRequest.subject)) },
        })
        expect(acceptReviewRequest).toHaveBeenCalledWith({ acceptedAt, reviewRequestId: reviewRequest.id })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, { resolveDatasetId: () => Effect.succeed(dataset) }),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintError }),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when it is neither a preprint nor a dataset',
    [fc.uuid(), fc.receivedReviewRequest(), fc.instant(), fc.datasetId()],
    ([reviewRequestId, reviewRequest, rejectedAt, datasetId]) =>
      Effect.gen(function* () {
        const rejectReviewRequest = vi.fn<(typeof ReviewRequests.ReviewRequestCommands.Service)['rejectReviewRequest']>(
          () => Effect.void,
        )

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
          reason: 'unsupported-work',
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, { resolveDatasetId: () => new Datasets.NotADataset({ datasetId }) }),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => new Preprints.NotAPreprint({}) }),
          Layer.mock(ReviewRequests.ReviewRequests, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when it can't be found",
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.zenodoDatasetId().map(id => id.value) }),
      fc
        .tuple(fc.anything(), fc.datasetId())
        .chain(([cause, datasetId]) =>
          fc.constantFrom(
            Tuple.make(new Preprints.PreprintIsNotFound({ cause }), new Datasets.NotADataset({ cause, datasetId })),
            Tuple.make(new Preprints.NotAPreprint({ cause }), new Datasets.DatasetIsNotFound({ cause, datasetId })),
            Tuple.make(
              new Preprints.PreprintIsNotFound({ cause }),
              new Datasets.DatasetIsNotFound({ cause, datasetId }),
            ),
          ),
        ),
    ],
    ([reviewRequestId, reviewRequest, [preprintError, datasetError]]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new ReviewRequests.WorkIsNotFound({})))
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, { resolveDatasetId: () => datasetError }),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintError }),
          Layer.mock(ReviewRequests.ReviewRequests, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when it can't be loaded",
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.zenodoDatasetId().map(id => id.value) }),
      fc
        .tuple(fc.anything(), fc.datasetId())
        .chain(([cause, datasetId]) =>
          fc.oneof(
            fc.constant(
              Tuple.make(
                Effect.fail(new Preprints.PreprintIsUnavailable({ cause })),
                Effect.fail(new Datasets.DatasetIsUnavailable({ cause, datasetId })),
                new Preprints.PreprintIsUnavailable({ cause }) as unknown,
              ),
            ),
            fc.constant(
              Tuple.make(
                Effect.fail(new Preprints.NotAPreprint({ cause })),
                Effect.fail(new Datasets.DatasetIsUnavailable({ cause, datasetId })),
                new Datasets.DatasetIsUnavailable({ cause, datasetId }) as unknown,
              ),
            ),
          ),
        ),
    ],
    ([reviewRequestId, reviewRequest, [preprintResult, datasetResult, error]]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.ProcessReceivedReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(
          Result.fail(new ReviewRequests.FailedToProcessReceivedReviewRequest({ cause: error })),
        )
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, { resolveDatasetId: () => datasetResult }),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => preprintResult }),
          Layer.mock(ReviewRequests.ReviewRequests, {}),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the subject can't be recognized",
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.preprintDoi() }),
      fc.preprintId(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new UnableToHandleCommand({ cause }),
            new ReviewRequests.ReviewRequestHasBeenRejected({ cause }),
            new ReviewRequests.UnknownReviewRequest({ cause }),
          ),
        ),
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
          Layer.mock(ReviewRequests.ReviewRequests, { recognizeReviewRequestSubject: () => error }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    'when the subject was already known to be something else',
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.preprintDoi() }),
      fc.instant(),
      fc.preprintId(),
      fc.anything().map(cause => new ReviewRequests.ReviewRequestSubjectHasAlreadyBeenRecognized({ cause })),
    ],
    ([reviewRequestId, reviewRequest, rejectedAt, preprint, error]) =>
      Effect.gen(function* () {
        const rejectReviewRequest = vi.fn<(typeof ReviewRequests.ReviewRequestCommands.Service)['rejectReviewRequest']>(
          () => Effect.void,
        )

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
          reason: 'unsupported-work',
        })
      }).pipe(
        Effect.provide([
          Layer.mock(Datasets.Datasets, {}),
          Layer.mock(Preprints.Preprints, { resolvePreprintId: () => Effect.succeed(preprint) }),
          Layer.mock(ReviewRequests.ReviewRequests, { recognizeReviewRequestSubject: () => error }),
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
      fc.receivedReviewRequest({ subject: fc.preprintDoi() }),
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
          Layer.mock(ReviewRequests.ReviewRequests, { recognizeReviewRequestSubject: () => error }),
          Layer.mock(ReviewRequests.ReviewRequestCommands, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, {
            getReceivedReviewRequest: () => Effect.succeed(reviewRequest),
          }),
        ]),
      ),
  )

  it.effect.prop(
    "when the review request can't be accepted",
    [
      fc.uuid(),
      fc.receivedReviewRequest({ subject: fc.preprintDoi() }),
      fc.preprintId(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new UnableToHandleCommand({ cause }),
            new ReviewRequests.ReviewRequestSubjectHasNotBeenRecognized({ cause }),
          ),
        ),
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
          Layer.mock(ReviewRequests.ReviewRequests, {
            recognizeReviewRequestSubject: () => Effect.void,
            acceptReviewRequest: () => error,
          }),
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
          Layer.mock(ReviewRequests.ReviewRequests, {}),
          Layer.mock(ReviewRequests.ReviewRequestQueries, { getReceivedReviewRequest: () => error }),
        ]),
      ),
  )
})
