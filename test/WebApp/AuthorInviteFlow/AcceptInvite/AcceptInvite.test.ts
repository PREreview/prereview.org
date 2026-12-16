import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { InvitationHasBeenDeclined } from '../../../../src/Domain/AuthorInvites/AcceptInvite.ts'
import { NothingToDo } from '../../../../src/Domain/AuthorInvites/GetNextExpectedCommandForAPrereviewerOnAReview.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import { renderCarryOnPage } from '../../../../src/WebApp/AuthorInviteFlow/AcceptInvite/CarryOnPage.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/AcceptInvite/index.ts'
import { RouteForCommand } from '../../../../src/WebApp/AuthorInviteFlow/RouteForCommand.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it, vi } from '../../../vitest.ts'

const nextExpectedCommand = fc.constantFrom<Array<AuthorInvites.NextExpectedCommand>>(
  'ChoosePersona',
  'ConfirmAuthorChoices',
)

describe('AcceptInvite', () => {
  it.effect.prop(
    'when the invitation can be accepted',
    [fc.uuid(), fc.oneof(fc.uuid(), fc.integer()), nextExpectedCommand, fc.supportedLocale(), fc.user()],
    ([invitationId, reviewId, nextExpectedCommand, locale, user]) => {
      const acceptInvite = vi.fn<AuthorInvites.AuthorInvites['Service']['acceptInvite']>(() => Effect.void)

      return Effect.gen(function* () {
        const actual = yield* _.AcceptInvite({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: RouteForCommand(nextExpectedCommand).href({ reviewId }),
        })
        expect(acceptInvite).toHaveBeenCalledWith(expect.objectContaining({ invitationId, orcidId: user.orcid }))
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            acceptInvite,
            hasInvitationBeenAccepted: () => Effect.succeed(false),
            getReviewIdForInvitation: () => Effect.succeed(reviewId),
            getNextExpectedCommandForAPrereviewerOnAReview: () => Effect.succeed(nextExpectedCommand),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      )
    },
  )

  it.effect.prop(
    'when the invitation has already been accepted',
    [fc.uuid(), fc.oneof(fc.uuid(), fc.integer()), nextExpectedCommand, fc.supportedLocale(), fc.user()],
    ([invitationId, reviewId, nextExpectedCommand, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.AcceptInvite({ invitationId })

        expect(actual).toStrictEqual(
          renderCarryOnPage({
            invitationId,
            nextStep: RouteForCommand(nextExpectedCommand).href({ reviewId }),
            locale,
          }),
        )
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            hasInvitationBeenAccepted: () => Effect.succeed(true),
            getReviewIdForInvitation: () => Effect.succeed(reviewId),
            getNextExpectedCommandForAPrereviewerOnAReview: () => Effect.succeed(nextExpectedCommand),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when the author choices have already been confirmed',
    [fc.uuid(), fc.oneof(fc.uuid(), fc.integer()), fc.boolean(), fc.supportedLocale(), fc.user()],
    ([invitationId, reviewId, hasBeenAccepted, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.AcceptInvite({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInvitePublished.href({ reviewId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            acceptInvite: () => Effect.void,
            hasInvitationBeenAccepted: () => Effect.succeed(hasBeenAccepted),
            getReviewIdForInvitation: () => Effect.succeed(reviewId),
            getNextExpectedCommandForAPrereviewerOnAReview: () => new NothingToDo(),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )

  it.effect.prop(
    'when the invitation has been declined',
    [fc.uuid(), fc.oneof(fc.uuid(), fc.integer()), fc.supportedLocale(), fc.user()],
    ([invitationId, reviewId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.AcceptInvite({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteDecline.href({ invitationId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, {
            acceptInvite: () => new InvitationHasBeenDeclined(),
            hasInvitationBeenAccepted: () => Effect.succeed(false),
            getReviewIdForInvitation: () => Effect.succeed(reviewId),
          }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})
