import { Array, Effect, Layer, pipe, Result } from 'effect'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import * as _ from '../../../../src/Domain/AuthorInvites/Workflows/SendAuthorInviteEmails.ts'
import * as DatasetReviews from '../../../../src/Domain/DatasetReviews/index.ts'
import { DataForAuthorInviteEmailsIsUnavailable } from '../../../../src/Domain/DatasetReviews/Queries/GetDataForAuthorInviteEmails/index.ts'
import { InvitationsToAppearAreUnavailable } from '../../../../src/Domain/PreprintReviews/GetListOfInvitationsToAppearOnAPreprintReview/index.ts'
import { UnknownPreprintReview } from '../../../../src/Domain/PreprintReviews/GetListOfInvitationsToAppearOnAPreprintReview/Query.ts'
import * as PreprintReviews from '../../../../src/Domain/PreprintReviews/index.ts'
import * as Prereviews from '../../../../src/Domain/Prereviews/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import { Email } from '../../../../src/ExternalInteractions/index.ts'
import type { Uuid } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const data = () =>
  fc.record({
    inviter: fc.persona(),
    subject: fc.record({ language: fc.languageCode(), title: fc.html() }),
  })

const invitations = () =>
  fc.nonEmptyArray(fc.record({ invitationId: fc.uuid(), name: fc.name(), emailAddress: fc.emailAddress() }))

const reviewType = () => fc.constantFrom('DatasetReview', 'PreprintReview')

type Data = Effect.Success<ReturnType<typeof DatasetReviews.DatasetReviewQueries.Service.getDataForAuthorInviteEmails>>

const reviewLayers = (reviewId: Uuid.Uuid, type: 'DatasetReview' | 'PreprintReview', data: Data) =>
  type === 'DatasetReview'
    ? Layer.mergeAll(
        Layer.mock(Prereviews.Prereviews, {
          getPrereviewType: () => Effect.succeed({ _tag: 'DatasetReview', id: reviewId }),
        }),
        Layer.mock(DatasetReviews.DatasetReviewQueries, { getDataForAuthorInviteEmails: () => Effect.succeed(data) }),
        Layer.mock(PreprintReviews.PreprintReviews, {}),
      )
    : Layer.mergeAll(
        Layer.mock(Prereviews.Prereviews, {
          getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
        }),
        Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
        Layer.mock(PreprintReviews.PreprintReviews, {
          getListOfInvitationsToAppearOnAPreprintReview: () => Effect.succeed(data),
        }),
      )

describe('SendAuthorInviteEmails', () => {
  describe('when the review can be loaded', () => {
    describe('when there are authors needing to be invited', () => {
      it.effect.prop(
        'sends an email',
        [fc.uuid(), reviewType(), data(), invitations()],
        ([reviewId, type, data, invitations]) =>
          Effect.gen(function* () {
            const inviteAuthorToReview = vi.fn<(typeof Email.Email.Service)['inviteAuthorToReview']>(() => Effect.void)
            const hasAnEmailToInviteAuthorBeenSent = vi.fn<
              (typeof AuthorInvites.AuthorInvites.Service)['hasAnEmailToInviteAuthorBeenSent']
            >(() => Effect.succeed(false))
            const recordEmailSentToInviteAuthor = vi.fn<
              (typeof AuthorInvites.AuthorInvites.Service)['recordEmailSentToInviteAuthor']
            >(() => Effect.void)

            const actual = yield* pipe(
              _.SendAuthorInviteEmails(reviewId),
              Effect.provide([
                Layer.mock(Email.Email, { inviteAuthorToReview }),
                Layer.mock(AuthorInvites.AuthorInvites, {
                  hasAnEmailToInviteAuthorBeenSent,
                  recordEmailSentToInviteAuthor,
                }),
              ]),
              Effect.result,
            )

            expect(actual).toStrictEqual(Result.void)
            expect(inviteAuthorToReview).toHaveBeenCalledTimes(Array.length(invitations))
            expect(inviteAuthorToReview).toHaveBeenCalledWith(
              expect.objectContaining({ invitationId: invitations[0].invitationId, subject: data.subject }),
            )
            expect(hasAnEmailToInviteAuthorBeenSent).toHaveBeenCalledTimes(Array.length(invitations))
            expect(recordEmailSentToInviteAuthor).toHaveBeenCalledTimes(Array.length(invitations))
          }).pipe(
            Effect.provide([
              Layer.mock(AuthorInvites.AuthorInvites, {}),
              reviewLayers(reviewId, type, { ...data, invitations }),
              Layer.mock(Email.Email, {}),
            ]),
          ),
      )
    })

    it.effect.prop(
      'when there are no more invitations to send',
      [fc.uuid(), reviewType(), data(), invitations()],
      ([reviewId, type, data, invitations]) =>
        Effect.gen(function* () {
          const actual = yield* pipe(_.SendAuthorInviteEmails(reviewId), Effect.result)

          expect(actual).toStrictEqual(Result.void)
        }).pipe(
          Effect.provide([
            Layer.mock(AuthorInvites.AuthorInvites, {
              hasAnEmailToInviteAuthorBeenSent: () => Effect.succeed(true),
            }),
            reviewLayers(reviewId, type, { ...data, invitations }),
            Layer.mock(Email.Email, {}),
          ]),
        ),
    )

    it.effect.prop('when there are no invitations', [fc.uuid(), reviewType(), data()], ([reviewId, type, data]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.SendAuthorInviteEmails(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.void)
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          reviewLayers(reviewId, type, { ...data, invitations: [] }),
          Layer.mock(Email.Email, {}),
        ]),
      ),
    )
  })

  it.effect.prop(
    "when the type of review can't be found",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(new Prereviews.PrereviewIsNotFound(), new Prereviews.PrereviewIsUnavailable({ cause })),
        ),
    ],
    ([reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.SendAuthorInviteEmails(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new _.FailedToSendAuthorInviteEmails({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(Prereviews.Prereviews, { getPrereviewType: () => error }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(Email.Email, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when a dataset review can't be loaded",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new DatasetReviews.UnknownDatasetReview({ cause }),
            new DataForAuthorInviteEmailsIsUnavailable({ cause }),
            new Queries.UnableToQuery({ cause }),
          ),
        ),
    ],
    ([reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.SendAuthorInviteEmails(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new _.FailedToSendAuthorInviteEmails({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'DatasetReview', id: reviewId }),
          }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, { getDataForAuthorInviteEmails: () => error }),
          Layer.mock(PreprintReviews.PreprintReviews, {}),
          Layer.mock(Email.Email, {}),
        ]),
      ),
  )

  it.effect.prop(
    "when a preprint review can't be loaded",
    [
      fc.uuid(),
      fc
        .anything()
        .chain(cause =>
          fc.constantFrom(
            new UnknownPreprintReview(),
            new InvitationsToAppearAreUnavailable({ cause }),
            new Queries.UnableToQuery({ cause }),
          ),
        ),
    ],
    ([reviewId, error]) =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.SendAuthorInviteEmails(reviewId), Effect.result)

        expect(actual).toStrictEqual(Result.fail(new _.FailedToSendAuthorInviteEmails({ cause: error })))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {}),
          Layer.mock(Prereviews.Prereviews, {
            getPrereviewType: () => Effect.succeed({ _tag: 'PreprintReview', id: reviewId }),
          }),
          Layer.mock(DatasetReviews.DatasetReviewQueries, {}),
          Layer.mock(PreprintReviews.PreprintReviews, { getListOfInvitationsToAppearOnAPreprintReview: () => error }),
          Layer.mock(Email.Email, {}),
        ]),
      ),
  )
})
