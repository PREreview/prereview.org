import { Effect, Option, pipe } from 'effect'
import { ZenodoRecords } from '../../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { PreprintReviews } from '../../PreprintReviews.ts'

export const CreateRecordOnZenodo = Effect.fn('PreprintReviews.createRecordOnZenodo')(
  function* (preprintReviewId: Uuid.Uuid) {
    // An earlier attempt may have created the record but stopped before finishing, so pick up where it left off.
    const existingRecordId = yield* pipe(
      PreprintReviews.getZenodoRecordIdForAPreprintReview(preprintReviewId),
      Effect.asSome,
      Effect.catchTag('PreprintReviewNotFound', () => Effect.succeedNone),
    )

    if (Option.isSome(existingRecordId)) {
      const doi = yield* ZenodoRecords.ZenodoRecords.getReservedDoi(existingRecordId.value)

      return { recordId: existingRecordId.value, doi }
    }

    const data = yield* PreprintReviews.getDataForZenodoRecord(preprintReviewId)

    const { recordId, doi } = yield* ZenodoRecords.createRecordForPreprintReview({
      ...data,
      language: Option.some(data.language),
      preprintReviewId,
    })

    yield* PreprintReviews.markRecordCreatedOnZenodo({ preprintReviewId, recordId })

    return { recordId, doi }
  },
  Effect.catch(error => new Errors.FailedToCreateRecordOnZenodo({ cause: error })),
)
