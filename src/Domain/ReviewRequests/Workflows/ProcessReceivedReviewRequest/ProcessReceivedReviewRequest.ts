import { Data, Effect, Option, pipe } from 'effect'
import { Doi, type Handle, Temporal, type Uuid } from '../../../../types/index.ts'
import * as Datasets from '../../../Datasets/index.ts'
import type * as Events from '../../../Events/index.ts'
import * as Preprints from '../../../Preprints/index.ts'
import * as Errors from '../../Errors.ts'
import { ReviewRequests } from '../../ReviewRequests.ts'

export const ProcessReceivedReviewRequest = Effect.fn('Workflows.ProcessReceivedReviewRequest')(
  function* (reviewRequestId: Uuid.Uuid) {
    const reviewRequest = yield* ReviewRequests.getReceivedReviewRequest({ reviewRequestId })

    yield* pipe(
      Effect.gen(function* () {
        const subject = yield* recognizeWork(reviewRequest.subject)

        yield* ReviewRequests.recognizeReviewRequestSubject({ reviewRequestId: reviewRequest.id, subject })

        const acceptedAt = yield* Temporal.currentInstant

        yield* ReviewRequests.acceptReviewRequest({
          acceptedAt,
          reviewRequestId: reviewRequest.id,
        })
      }),
      Effect.catchTag(
        ['UnsupportedWork', 'ReviewRequestSubjectHasAlreadyBeenRecognized'],
        Effect.fnUntraced(function* () {
          const rejectedAt = yield* Temporal.currentInstant

          yield* ReviewRequests.rejectReviewRequest({
            rejectedAt,
            reviewRequestId: reviewRequest.id,
            reason: 'unsupported-work',
          })
        }),
      ),
    )
  },
  Effect.catchTag('ReviewRequestHasBeenWithdrawn', () => Effect.void),
  Effect.catchIf(
    error => error._tag !== 'WorkIsNotFound',
    error => new Errors.FailedToProcessReceivedReviewRequest({ cause: error }),
  ),
)

class UnsupportedWork extends Data.TaggedError('UnsupportedWork') {}

type Subject = Events.ReviewRequestSubjectWasRecognized['subject']

const recognizeWork = (
  subject: Doi.Doi | Handle.Handle,
): Effect.Effect<
  Subject,
  UnsupportedWork | Errors.WorkIsNotFound | Preprints.PreprintIsUnavailable | Datasets.DatasetIsUnavailable,
  Preprints.Preprints | Datasets.Datasets
> => (Doi.isDoi(subject) ? recognizeWorkWithADoi(subject) : recognizeWorkWithAHandle(subject))

const recognizeWorkWithAHandle = (
  handle: Handle.Handle,
): Effect.Effect<
  Subject,
  UnsupportedWork | Errors.WorkIsNotFound | Preprints.PreprintIsUnavailable,
  Preprints.Preprints
> =>
  Option.match(Preprints.parsePreprintHandle(handle), {
    onNone: () => Effect.fail(new UnsupportedWork()),
    onSome: preprintId =>
      pipe(
        Preprints.resolvePreprintId(preprintId),
        Effect.as({ type: 'preprint' as const, id: preprintId }),
        Effect.catchTag('NotAPreprint', () => new UnsupportedWork()),
        Effect.catchTag('PreprintIsNotFound', () => new Errors.WorkIsNotFound({})),
      ),
  })

const recognizeWorkWithADoi = (
  doi: Doi.Doi,
): Effect.Effect<
  Subject,
  UnsupportedWork | Errors.WorkIsNotFound | Preprints.PreprintIsUnavailable | Datasets.DatasetIsUnavailable,
  Preprints.Preprints | Datasets.Datasets
> =>
  pipe(
    tryAsAPreprint(doi),
    Effect.catchTag('NotAPreprint', () =>
      pipe(
        tryAsADataset(doi),
        Effect.catchTag('NotADataset', () => new UnsupportedWork()),
        Effect.catchTag('DatasetIsNotFound', () => new Errors.WorkIsNotFound({})),
      ),
    ),
    Effect.catchTag('PreprintIsNotFound', () =>
      pipe(
        tryAsADataset(doi),
        Effect.catchTag(['NotADataset', 'UnsupportedWork', 'DatasetIsNotFound'], () => new Errors.WorkIsNotFound({})),
      ),
    ),
  )

const tryAsAPreprint = (
  doi: Doi.Doi,
): Effect.Effect<
  Subject,
  Preprints.NotAPreprint | Preprints.PreprintIsNotFound | Preprints.PreprintIsUnavailable,
  Preprints.Preprints
> =>
  Option.match(Preprints.parsePreprintDoi(doi), {
    onNone: () => Effect.fail(new Preprints.NotAPreprint({})),
    onSome: preprintId =>
      Effect.as(Preprints.resolvePreprintId(preprintId), { type: 'preprint' as const, id: preprintId }),
  })

const tryAsADataset = (
  doi: Doi.Doi,
): Effect.Effect<
  Subject,
  UnsupportedWork | Datasets.NotADataset | Datasets.DatasetIsNotFound | Datasets.DatasetIsUnavailable,
  Datasets.Datasets
> =>
  Option.match(Datasets.parseDatasetDoi(doi), {
    onNone: () => Effect.fail(new UnsupportedWork()),
    onSome: datasetId => Effect.as(Datasets.resolveDatasetId(datasetId), { type: 'dataset' as const, id: datasetId }),
  })
