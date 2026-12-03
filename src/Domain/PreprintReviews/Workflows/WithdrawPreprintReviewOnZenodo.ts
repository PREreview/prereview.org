import { Effect } from 'effect'
import { ZenodoRecords } from '../../../ExternalInteractions/index.ts'
import * as Errors from '../Errors.ts'

export const WithdrawOnZenodo = Effect.fn('PreprintReviews.withdrawOnZenodo')(
  function* (preprintReviewId: number) {
    yield* ZenodoRecords.withdrawRecordForPreprintReview(preprintReviewId)
  },
  Effect.catchTag(
    'FailedToWithdrawRecordForPreprintReview',
    error => new Errors.FailedToWithdrawPreprintReviewOnZenodo({ cause: error }),
  ),
)
