import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { InvitationHasBeenDeclined } from '../../../../src/Domain/AuthorInvites/AcceptInvite.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { LoggedInUser } from '../../../../src/user.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/AcceptInvite/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('AcceptInvite', () => {
  it.effect.prop(
    'when the invitation has been declined',
    [fc.uuid(), fc.supportedLocale(), fc.user()],
    ([invitationId, locale, user]) =>
      Effect.gen(function* () {
        const actual = yield* _.AcceptInvite({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'RedirectResponse',
          status: StatusCodes.SeeOther,
          location: Routes.AuthorInviteDecline.href({ invitationId }),
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { acceptInvite: () => new InvitationHasBeenDeclined() }),
          Layer.succeed(Locale, locale),
          Layer.succeed(LoggedInUser, user),
        ]),
      ),
  )
})
