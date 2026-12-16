import { Effect, Layer, Result } from 'effect'
import { Queries } from '../../../../src/Domain/Events/index.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/Workflows/WithdrawPreprintReviewOnZenodo.ts'
import { ZenodoRecords } from '../../../../src/ExternalInteractions/index.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const preprintReviewId = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const recordId = 654334

describe('WithdrawOnZenodo', () => {
  it.effect('withdraws the record', () =>
    Effect.gen(function* () {
      const getZenodoRecordIdForAPreprintReview = vi.fn<
        typeof PreprintReviews.PreprintReviews.Service.getZenodoRecordIdForAPreprintReview
      >(() => Effect.succeed(recordId))
      const withdrawRecordForPreprintReview = vi.fn<
        typeof ZenodoRecords.ZenodoRecords.Service.withdrawRecordForPreprintReview
      >(() => Effect.void)

      const actual = yield* Effect.result(_.WithdrawOnZenodo(preprintReviewId)).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, { getZenodoRecordIdForAPreprintReview }),
          Layer.mock(ZenodoRecords.ZenodoRecords, { withdrawRecordForPreprintReview }),
        ]),
      )

      expect(actual).toStrictEqual(Result.void)
      expect(getZenodoRecordIdForAPreprintReview).toHaveBeenCalledWith(preprintReviewId)
      expect(withdrawRecordForPreprintReview).toHaveBeenCalledWith(recordId)
    }),
  )

  it.effect.each([new PreprintReviews.PreprintReviewNotFound({}), new Queries.UnableToQuery({})])(
    "when the record can't be found (%s)",
    error =>
      Effect.gen(function* () {
        const actual = yield* Effect.result(_.WithdrawOnZenodo(preprintReviewId)).pipe(
          Effect.provide([
            Layer.mock(PreprintReviews.PreprintReviews, {
              getZenodoRecordIdForAPreprintReview: () => Effect.fail(error),
            }),
            Layer.mock(ZenodoRecords.ZenodoRecords, {}),
          ]),
        )

        expect(actual).toStrictEqual(
          Result.fail(new PreprintReviews.FailedToWithdrawPreprintReviewOnZenodo({ cause: error })),
        )
      }),
  )

  it.effect("when the record can't be withdrawn", () =>
    Effect.gen(function* () {
      const error = new ZenodoRecords.FailedToWithdrawRecordForPreprintReview({})

      const actual = yield* Effect.result(_.WithdrawOnZenodo(preprintReviewId)).pipe(
        Effect.provide([
          Layer.mock(PreprintReviews.PreprintReviews, {
            getZenodoRecordIdForAPreprintReview: () => Effect.succeed(recordId),
          }),
          Layer.mock(ZenodoRecords.ZenodoRecords, { withdrawRecordForPreprintReview: () => Effect.fail(error) }),
        ]),
      )

      expect(actual).toStrictEqual(
        Result.fail(new PreprintReviews.FailedToWithdrawPreprintReviewOnZenodo({ cause: error })),
      )
    }),
  )
})
