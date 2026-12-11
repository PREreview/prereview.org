import { Effect, Layer, pipe, Result } from 'effect'
import {
  FailedToCategorizeReviewRequest,
  ReviewRequestCannotBeCategorized,
  ReviewRequests,
  ReviewRequestsAreUnavailable,
  ReviewRequestWasAlreadyCategorized,
  UnknownReviewRequest,
} from '../../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../../src/Domain/ReviewRequests/Workflows/CategorizeReviewRequest/CategorizeReviewRequest.ts'
import { UnableToHandleCommand } from '../../../../../src/EventSourcing/Commands.ts'
import { OpenAlexWorks } from '../../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../../fc.ts'
import { describe, expect, it, vi } from '../../../../vitest.ts'

describe('CategorizeReviewRequest', () => {
  describe('when the request can be categorized', () => {
    it.effect.prop(
      'when the command can be completed',
      [
        fc.uuid(),
        fc.reviewRequestToCategorize(),
        fc.record({ language: fc.some(fc.languageCode()), topics: fc.array(fc.topicId()) }),
      ],
      ([reviewRequestId, reviewRequest, categories]) =>
        Effect.gen(function* () {
          const getCategoriesForAReviewRequest = vi.fn<
            (typeof OpenAlexWorks.OpenAlexWorks.Service)['getCategoriesForAReviewRequest']
          >(() => Effect.succeed(categories))
          const categorizeReviewRequest = vi.fn<(typeof ReviewRequests.Service)['categorizeReviewRequest']>(
            () => Effect.void,
          )

          const actual = yield* pipe(
            _.CategorizeReviewRequest(reviewRequestId),
            Effect.provide([
              Layer.mock(OpenAlexWorks.OpenAlexWorks, { getCategoriesForAReviewRequest }),
              Layer.mock(ReviewRequests, {
                getReviewRequestToCategorize: () => Effect.succeed(reviewRequest),
                categorizeReviewRequest,
              }),
            ]),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(getCategoriesForAReviewRequest).toHaveBeenCalledWith(reviewRequest.subject.id)
          expect(categorizeReviewRequest).toHaveBeenCalledWith({
            language: reviewRequest.subject.language,
            topics: categories.topics,
            reviewRequestId,
          })
        }),
    )

    it.effect.prop(
      "when the command can't be completed",
      [
        fc.uuid(),
        fc.reviewRequestToCategorize(),
        fc.record({ language: fc.some(fc.languageCode()), topics: fc.array(fc.topicId()) }),
        fc
          .anything()
          .chain(cause =>
            fc.constantFrom(new ReviewRequestWasAlreadyCategorized({ cause }), new UnableToHandleCommand({ cause })),
          ),
      ],
      ([reviewRequestId, reviewRequest, categories, error]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.CategorizeReviewRequest(reviewRequestId), Effect.result)

          expect(actual).toStrictEqual(Result.fail(new FailedToCategorizeReviewRequest({ cause: error })))
        }).pipe(
          Effect.provide([
            Layer.mock(OpenAlexWorks.OpenAlexWorks, {
              getCategoriesForAReviewRequest: () => Effect.succeed(categories),
            }),
            Layer.mock(ReviewRequests, {
              getReviewRequestToCategorize: () => Effect.succeed(reviewRequest),
              categorizeReviewRequest: () => error,
            }),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the request can't be categorized",
    [
      fc.uuid(),
      fc.reviewRequestToCategorize(),
      fc.anything().map(cause => new OpenAlexWorks.CategoriesAreNotAvailable({ cause })),
    ],
    ([reviewRequestId, reviewRequest, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.CategorizeReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToCategorizeReviewRequest({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(OpenAlexWorks.OpenAlexWorks, { getCategoriesForAReviewRequest: () => error }),
          Layer.mock(ReviewRequests, { getReviewRequestToCategorize: () => Effect.succeed(reviewRequest) }),
        ]),
      ),
  )

  it.effect.prop(
    "when the review request can't be categorized",
    [fc.uuid(), fc.anything().map(cause => new ReviewRequestCannotBeCategorized({ cause }))],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* _.CategorizeReviewRequest(reviewRequestId)

        expect(actual).toStrictEqual(undefined)
      }).pipe(
        Effect.provide([
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToCategorize: () => error }),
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
          fc.constantFrom(new UnknownReviewRequest({ cause }), new ReviewRequestsAreUnavailable({ cause })),
        ),
    ],
    ([reviewRequestId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.CategorizeReviewRequest(reviewRequestId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new FailedToCategorizeReviewRequest({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(OpenAlexWorks.OpenAlexWorks, {}),
          Layer.mock(ReviewRequests, { getReviewRequestToCategorize: () => error }),
        ]),
      ),
  )
})
