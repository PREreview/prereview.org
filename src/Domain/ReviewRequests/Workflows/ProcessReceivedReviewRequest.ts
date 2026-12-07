import { Effect, Match, pipe } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Commands from '../Commands/index.ts'
import * as Errors from '../Errors.ts'
import * as Queries from '../Queries/index.ts'

export const ProcessReceivedReviewRequest = Effect.fn('ReviewRequests.processReceivedReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* Queries.getReceivedReviewRequest({ reviewRequestId })

    yield* Match.valueTags(reviewRequest, {
      ReceivedReviewRequestForAPreprint: reviewRequest =>
        pipe(
          Effect.gen(function* () {
            yield* Preprints.resolvePreprintId(reviewRequest.preprintId)

            const acceptedAt = yield* Temporal.currentInstant

            yield* Commands.acceptReviewRequest({
              acceptedAt,
              reviewRequestId: reviewRequest.id,
            })
          }),
          Effect.catchTag(
            'NotAPreprint',
            Effect.fnUntraced(function* () {
              const rejectedAt = yield* Temporal.currentInstant

              yield* Commands.rejectReviewRequest({
                rejectedAt,
                reviewRequestId: reviewRequest.id,
                reason: 'not-a-preprint',
              })
            }),
          ),
        ),
      ReceivedReviewRequestForADataset: reviewRequest =>
        pipe(
          Effect.gen(function* () {
            yield* Datasets.resolveDatasetId(reviewRequest.datasetId)

            const acceptedAt = yield* Temporal.currentInstant

            yield* Commands.acceptReviewRequest({
              acceptedAt,
              reviewRequestId: reviewRequest.id,
            })
          }),
          Effect.catchTag(
            'NotADataset',
            Effect.fnUntraced(function* () {
              const rejectedAt = yield* Temporal.currentInstant

              yield* Commands.rejectReviewRequest({
                rejectedAt,
                reviewRequestId: reviewRequest.id,
                reason: 'not-a-dataset',
              })
            }),
          ),
        ),
    })
  },
  Effect.catchTag('ReviewRequestHasBeenWithdrawn', () => Effect.void),
  Effect.catchIf(
    error => error._tag !== 'PreprintIsNotFound' && error._tag !== 'DatasetIsNotFound',
    error => new Errors.FailedToProcessReceivedReviewRequest({ cause: error }),
  ),
)
