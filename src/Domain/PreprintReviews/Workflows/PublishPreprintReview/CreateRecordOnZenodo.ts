import { Effect, Option } from 'effect'
import { ZenodoRecords } from '../../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../../types/index.ts'
import * as Errors from '../../Errors.ts'
import { PreprintReviews } from '../../PreprintReviews.ts'

export const CreateRecordOnZenodo = Effect.fn('PreprintReviews.createRecordOnZenodo')(
  function* (preprintReviewId: Uuid.Uuid) {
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
