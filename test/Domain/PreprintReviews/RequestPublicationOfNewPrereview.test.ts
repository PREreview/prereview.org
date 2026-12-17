import { Array, Effect, Layer } from 'effect'
import { TestClock } from 'effect/testing'
import * as Commands from '../../../src/Domain/Events/Commands.ts'
import * as _ from '../../../src/Domain/PreprintReviews/RequestPublicationOfNewPrereview.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import { Uuid } from '../../../src/types/index.ts'
import * as fc from '../../WebApp/write-review/fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

const uuids = (preprintReviewId: Uuid.Uuid, invitationIds: ReadonlyArray<Uuid.Uuid>) => {
  const v4 = vi.fn<typeof Uuid.GenerateUuid.Service.v4>()
  Array.forEach([preprintReviewId, ...invitationIds], id => v4.mockReturnValueOnce(Effect.succeed(id)))

  return Layer.mock(Uuid.GenerateUuid, { v4 })
}

describe('RequestPublicationOfNewPrereview', () => {
  it.effect.prop(
    'imports the review, adds the invitations and requests publication',
    [
      fc.completedForm(),
      fc.indeterminatePreprintId(),
      fc.orcidId(),
      fc.uuid(),
      fc.uniqueArray(fc.uuid(), { minLength: 30, maxLength: 30 }),
      fc.instant(),
    ],
    ([form, preprintId, authorId, preprintReviewId, invitationIds, now]) =>
      Effect.gen(function* () {
        yield* TestClock.setTime(now.epochMilliseconds)
        const calls: Array<string> = []
        const importUnpublishedPreprintReview = vi.fn<
          typeof PreprintReviews.PreprintReviews.Service.importUnpublishedPreprintReview
        >(() => Effect.sync(() => calls.push('import')))
        const addInvitationToAppearOnAPreprintReview = vi.fn<
          typeof PreprintReviews.PreprintReviews.Service.addInvitationToAppearOnAPreprintReview
        >(() => Effect.sync(() => calls.push('invite')))
        const requestPublicationOfPreprintReview = vi.fn<
          typeof PreprintReviews.PreprintReviews.Service.requestPublicationOfPreprintReview
        >(() => Effect.sync(() => calls.push('request')))

        const actual = yield* _.RequestPublicationOfNewPrereview({ form, preprintId, authorId }).pipe(
          Effect.provide(
            Layer.mergeAll(
              Layer.mock(PreprintReviews.PreprintReviews, {
                importUnpublishedPreprintReview,
                addInvitationToAppearOnAPreprintReview,
                requestPublicationOfPreprintReview,
              }),
              uuids(preprintReviewId, invitationIds),
            ),
          ),
        )

        const otherAuthors = form.moreAuthors === 'yes' ? form.otherAuthors : []

        expect(actual).toStrictEqual(preprintReviewId)
        expect(calls).toStrictEqual(['import', ...Array.map(otherAuthors, () => 'invite'), 'request'])
        expect(importUnpublishedPreprintReview).toHaveBeenCalledWith({
          preprintReviewId,
          authorId,
          persona: form.persona,
          ...(typeof form.club === 'string' ? { club: form.club } : {}),
          preprintId,
          license: PreprintReviews.getLicense(form),
          useOfAi: PreprintReviews.formToUseOfAi(form),
          competingInterests: PreprintReviews.formToCompetingInterests(form),
          content: PreprintReviews.formToContent(form),
        })
        Array.forEach(otherAuthors, ({ name, emailAddress }, i) =>
          expect(addInvitationToAppearOnAPreprintReview).toHaveBeenNthCalledWith(i + 1, {
            preprintReviewId,
            invitationId: invitationIds[i],
            name,
            emailAddress,
          }),
        )
        expect(requestPublicationOfPreprintReview).toHaveBeenCalledWith({ preprintReviewId, requestedAt: now })
      }),
  )

  it.effect.prop(
    "fails when a command can't be handled",
    [fc.completedForm(), fc.indeterminatePreprintId(), fc.orcidId(), fc.uuid()],
    ([form, preprintId, authorId, preprintReviewId]) =>
      Effect.gen(function* () {
        const error = new Commands.UnableToHandleCommand({})

        const actual = yield* Effect.flip(_.RequestPublicationOfNewPrereview({ form, preprintId, authorId })).pipe(
          Effect.provide(
            Layer.mergeAll(
              Layer.mock(PreprintReviews.PreprintReviews, {
                importUnpublishedPreprintReview: () => Effect.void,
                addInvitationToAppearOnAPreprintReview: () => Effect.void,
                requestPublicationOfPreprintReview: () => error,
              }),
              Layer.mock(Uuid.GenerateUuid, { v4: () => Effect.succeed(preprintReviewId) }),
            ),
          ),
        )

        expect(actual).toStrictEqual(new _.FailedToRequestPublicationOfNewPrereview({ cause: error }))
      }),
  )
})
