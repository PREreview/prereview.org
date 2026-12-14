import { Array, Effect, HashSet, Layer, Option, pipe, Result } from 'effect'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/Workflows/NotifyReviewRequestersOfReview.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as Prereviewers from '../../../../src/Domain/Prereviewers/index.ts'
import { ReviewRequests } from '../../../../src/Domain/ReviewRequests/index.ts'
import { Email } from '../../../../src/ExternalInteractions/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

describe('NotifyReviewRequestersOfReview', () => {
  describe('when the review can be loaded', () => {
    describe('when there are requesters needing to be notified', () => {
      it.effect.prop(
        'sends an email',
        [
          fc.integer(),
          fc.prereview({ preprintId: fc.coarNotifyTargetPreprintId() }),
          fc.hashSet(fc.orcidId(), { minLength: 1 }),
          fc.record({
            name: fc.maybe(fc.name()),
            email: fc.emailAddress(),
          }),
        ],
        ([reviewId, review, requesters, contactDetails]) =>
          Effect.gen(function* () {
            const getContactDetails = vi.fn<(typeof Prereviewers.Prereviewers.Service)['getContactDetails']>(() =>
              Effect.succeed(contactDetails),
            )
            const notifyRequesterOfReview = vi.fn<(typeof Email.Email.Service)['notifyRequesterOfReview']>(
              () => Effect.void,
            )
            const recordEmailSentToNotifyPrereviewerOfAPrereview = vi.fn<
              (typeof PreprintReviews.PreprintReviews.Service)['recordEmailSentToNotifyPrereviewerOfAPrereview']
            >(() => Effect.void)

            const actual = yield* pipe(
              _.NotifyReviewRequestersOfReview(reviewId),
              Effect.provide([
                Layer.mock(Email.Email, { notifyRequesterOfReview }),
                Layer.mock(PreprintReviews.PreprintReviews, {
                  getPreprintReview: () => Effect.succeed(review),
                  hasAPrereviewerBeenNotifiedOfAReview: () => Effect.succeed(false),
                  recordEmailSentToNotifyPrereviewerOfAPrereview,
                }),
                Layer.mock(Prereviewers.Prereviewers, { getContactDetails }),
              ]),
              Effect.result,
            )

            expect(actual).toStrictEqual(Result.void)
            expect(getContactDetails).toHaveBeenCalledTimes(HashSet.size(requesters))
            expect(notifyRequesterOfReview).toHaveBeenCalledTimes(HashSet.size(requesters))
            expect(recordEmailSentToNotifyPrereviewerOfAPrereview).toHaveBeenCalledTimes(HashSet.size(requesters))
          }).pipe(
            Effect.provide(
              Layer.mock(ReviewRequests, {
                listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: () =>
                  Effect.succeed(requesters),
              }),
            ),
          ),
      )
    })

    it.effect.prop(
      'when there are no requesters needing to be notified',
      [fc.integer(), fc.prereview({ preprintId: fc.coarNotifyTargetPreprintId() }), fc.hashSet(fc.orcidId())],
      ([reviewId, review, requesters]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.NotifyReviewRequestersOfReview(reviewId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(Email.Email, {}),
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReview: () => Effect.succeed(review),
              hasAPrereviewerBeenNotifiedOfAReview: () => Effect.succeed(true),
            }),
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(ReviewRequests, {
              listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: () =>
                Effect.succeed(requesters),
            }),
          ]),
        ),
    )

    it.effect.prop(
      'uses the title that survives of a withdrawn preprint',
      [
        fc.integer(),
        fc.prereview(),
        fc.preprintId(),
        fc.languageCode(),
        fc.html(),
        fc.orcidId(),
        fc.record({ name: fc.maybe(fc.name()), email: fc.emailAddress() }),
      ],
      ([reviewId, review, preprintId, language, title, requester, contactDetails]) =>
        Effect.gen(function* () {
          const listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications = vi.fn<
            (typeof ReviewRequests.Service)['listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications']
          >(() => Effect.succeed(HashSet.make(requester)))
          const notifyRequesterOfReview = vi.fn<(typeof Email.Email.Service)['notifyRequesterOfReview']>(
            () => Effect.void,
          )

          const actual = yield* pipe(
            _.NotifyReviewRequestersOfReview(reviewId),
            Effect.provide([
              Layer.mock(Email.Email, { notifyRequesterOfReview }),
              Layer.mock(PreprintReviews.PreprintReviews, {
                getPreprintReview: () =>
                  Effect.succeed(
                    new PreprintReviews.Prereview({
                      ...review,
                      preprint: new PreprintReviews.WithdrawnPreprint({
                        id: preprintId,
                        title: { language, text: title },
                      }),
                    }),
                  ),
                hasAPrereviewerBeenNotifiedOfAReview: () => Effect.succeed(false),
                recordEmailSentToNotifyPrereviewerOfAPrereview: () => Effect.void,
              }),
              Layer.mock(Prereviewers.Prereviewers, { getContactDetails: () => Effect.succeed(contactDetails) }),
              Layer.mock(ReviewRequests, {
                listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
              }),
            ]),
            Effect.result,
          )

          expect(actual).toStrictEqual(Result.void)
          expect(listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications).toHaveBeenCalledWith(
            preprintId,
          )
          expect(notifyRequesterOfReview).toHaveBeenCalledWith({
            requester: { name: contactDetails.name, emailAddress: contactDetails.email },
            review: {
              author: Option.some(Array.headNonEmpty(review.authors.named).name),
              id: review.id,
              preprint: Preprints.PreprintTitle({ id: preprintId, language, title }),
            },
          })
        }),
    )

    it.effect.prop(
      "when the preprint's title isn't known",
      [
        fc.integer(),
        fc.prereview(),
        fc.oneof(
          fc.preprintId().map(id => new PreprintReviews.WithdrawnPreprint({ id })),
          fc.indeterminatePreprintId().map(id => new PreprintReviews.NoLongerAvailablePreprint({ id })),
        ),
      ],
      ([reviewId, review, preprint]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.NotifyReviewRequestersOfReview(reviewId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(Email.Email, {}),
            Layer.mock(PreprintReviews.PreprintReviews, {
              getPreprintReview: () => Effect.succeed(new PreprintReviews.Prereview({ ...review, preprint })),
            }),
            Layer.mock(Prereviewers.Prereviewers, {}),
            Layer.mock(ReviewRequests, {}),
          ]),
        ),
    )
  })

  it.effect.prop(
    "when the review can't be loaded",
    [
      fc.integer(),
      fc.constantFrom(
        new PreprintReviews.PrereviewIsNotFound(),
        new PreprintReviews.PrereviewIsUnavailable({}),
        new PreprintReviews.PrereviewWasRemoved(),
      ),
    ],
    ([reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.NotifyReviewRequestersOfReview(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new PreprintReviews.FailedToNotifyReviewRequesters({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(Email.Email, {}),
          Layer.mock(PreprintReviews.PreprintReviews, { getPreprintReview: () => error }),
          Layer.mock(Prereviewers.Prereviewers, {}),
          Layer.mock(ReviewRequests, {}),
        ]),
      ),
  )
})
