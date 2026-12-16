import { Effect } from 'effect'
import { ZenodoRecords } from '../../../ExternalInteractions/index.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Errors from '../Errors.ts'
import { PreprintReviews } from '../PreprintReviews.ts'

export const WithdrawOnZenodo = Effect.fn('PreprintReviews.withdrawOnZenodo')(
  function* (preprintReviewId: Uuid | number) {
    const recordId = yield* PreprintReviews.getZenodoRecordIdForAPreprintReview(preprintReviewId)

    yield* ZenodoRecords.withdrawRecordForPreprintReview(recordId)
  },
  Effect.catchTag(
    ['FailedToWithdrawRecordForPreprintReview', 'PreprintReviewNotFound', 'UnableToQuery'],
    error => new Errors.FailedToWithdrawPreprintReviewOnZenodo({ cause: error }),
  ),
)
