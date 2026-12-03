import { Effect, Layer, Result } from 'effect'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/Workflows/WithdrawPreprintReviewOnZenodo.ts'
import { ZenodoRecords } from '../../../../src/ExternalInteractions/index.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const preprintReviewId = 654334

describe('WithdrawOnZenodo', () => {
  it.effect('withdraws the record', () =>
    Effect.gen(function* () {
      const withdrawRecordForPreprintReview = vi.fn<
        typeof ZenodoRecords.ZenodoRecords.Service.withdrawRecordForPreprintReview
      >(() => Effect.void)

      const actual = yield* Effect.result(_.WithdrawOnZenodo(preprintReviewId)).pipe(
        Effect.provide(Layer.mock(ZenodoRecords.ZenodoRecords, { withdrawRecordForPreprintReview })),
      )

      expect(actual).toStrictEqual(Result.void)
      expect(withdrawRecordForPreprintReview).toHaveBeenCalledWith(preprintReviewId)
    }),
  )

  it.effect("when the record can't be withdrawn", () =>
    Effect.gen(function* () {
      const error = new ZenodoRecords.FailedToWithdrawRecordForPreprintReview({})

      const actual = yield* Effect.result(_.WithdrawOnZenodo(preprintReviewId)).pipe(
        Effect.provide(
          Layer.mock(ZenodoRecords.ZenodoRecords, { withdrawRecordForPreprintReview: () => Effect.fail(error) }),
        ),
      )

      expect(actual).toStrictEqual(
        Result.fail(new PreprintReviews.FailedToWithdrawPreprintReviewOnZenodo({ cause: error })),
      )
    }),
  )
})
