import { Effect, Layer } from 'effect'
import { Locale } from '../../../../src/Context.ts'
import { InvitationNotFound } from '../../../../src/Domain/AuthorInvites/HasInvitationBeenDeclined/Query.ts'
import * as AuthorInvites from '../../../../src/Domain/AuthorInvites/index.ts'
import * as Queries from '../../../../src/EventSourcing/Queries.ts'
import * as Routes from '../../../../src/routes.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as _ from '../../../../src/WebApp/AuthorInviteFlow/DeclinePage/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('DeclinePage', () => {
  it.effect.prop('when the invitation has been declined', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'StreamlinePageResponse',
        canonical: Routes.AuthorInviteDecline.href({ invitationId }),
        status: StatusCodes.OK,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
        allowRobots: false,
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, { hasInvitationBeenDeclined: () => Effect.succeed(true) }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop(
    'when the invitation has not been declined',
    [fc.uuid(), fc.supportedLocale()],
    ([invitationId, locale]) =>
      Effect.gen(function* () {
        const actual = yield* _.DeclinePage({ invitationId })

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.NotFound,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(
        Effect.provide([
          Layer.mock(AuthorInvites.AuthorInvites, { hasInvitationBeenDeclined: () => Effect.succeed(false) }),
          Layer.succeed(Locale, locale),
        ]),
      ),
  )

  it.effect.prop('when the invitation cannot be found', [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.NotFound,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => new InvitationNotFound(),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )

  it.effect.prop("when the invitation can't be checked", [fc.uuid(), fc.supportedLocale()], ([invitationId, locale]) =>
    Effect.gen(function* () {
      const actual = yield* _.DeclinePage({ invitationId })

      expect(actual).toStrictEqual({
        _tag: 'PageResponse',
        status: StatusCodes.ServiceUnavailable,
        title: expect.anything(),
        main: expect.anything(),
        skipToLabel: 'main',
        js: [],
      })
    }).pipe(
      Effect.provide([
        Layer.mock(AuthorInvites.AuthorInvites, {
          hasInvitationBeenDeclined: () => new Queries.UnableToQuery({}),
        }),
        Layer.succeed(Locale, locale),
      ]),
    ),
  )
})
