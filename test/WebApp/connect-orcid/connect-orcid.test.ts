import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import { UnableToQuery } from '../../../src/Domain/Events/Queries.ts'
import { OrcidRecordHasNeverBeenConnected } from '../../../src/Domain/Prereviewers/GetOrcidRecordConnection/index.ts'
import { Prereviewers } from '../../../src/Domain/Prereviewers/index.ts'
import { connectOrcidMatch, connectOrcidStartMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/connect-orcid/connect-orcid.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('connectOrcid', () => {
  describe('when the user is logged in', () => {
    it.effect.prop(
      'when ORCID is not already connected',
      [
        fc.user(),
        fc.supportedLocale(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
        ),
      ],
      ([user, locale, orcidConnection]) =>
        Effect.gen(function* () {
          const getOrcidRecordConnection = vi.fn<typeof Prereviewers.Service.getOrcidRecordConnection>(() =>
            Effect.fromResult(orcidConnection),
          )

          const runtime = yield* Effect.context<Prereviewers>().pipe(
            Effect.provide(Layer.mock(Prereviewers, { getOrcidRecordConnection })),
          )

          const actual = yield* Effect.promise(_.connectOrcid({ locale, user })({ runtime }))

          expect(actual).toStrictEqual({
            _tag: 'PageResponse',
            canonical: format(connectOrcidMatch.formatter, {}),
            status: StatusCodes.OK,
            title: expect.anything(),
            main: expect.anything(),
            skipToLabel: 'main',
            js: [],
          })
          expect(getOrcidRecordConnection).toHaveBeenCalledWith(user.orcid)
        }),
    )

    it.effect.prop(
      'when ORCID is connected',
      [
        fc.user(),
        fc.supportedLocale(),
        fc.record({
          _tag: fc.constant('Connected'),
          scopes: fc.hashSet(fc.nonEmptyString()),
          accessToken: fc.redacted(fc.nonEmptyString()),
        }),
      ],
      ([user, locale, orcidConnection]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<Prereviewers>()

          const actual = yield* Effect.promise(_.connectOrcid({ locale, user })({ runtime }))

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(connectOrcidStartMatch.formatter, {}),
          })
        }).pipe(
          Effect.provide(Layer.mock(Prereviewers, { getOrcidRecordConnection: () => Effect.succeed(orcidConnection) })),
        ),
    )

    it.effect.prop("when we can't load the ORCID token", [fc.user(), fc.supportedLocale()], ([user, locale]) =>
      Effect.gen(function* () {
        const runtime = yield* Effect.context<Prereviewers>()

        const actual = yield* Effect.promise(_.connectOrcid({ locale, user })({ runtime }))

        expect(actual).toStrictEqual({
          _tag: 'PageResponse',
          status: StatusCodes.ServiceUnavailable,
          title: expect.anything(),
          main: expect.anything(),
          skipToLabel: 'main',
          js: [],
        })
      }).pipe(Effect.provide(Layer.mock(Prereviewers, { getOrcidRecordConnection: () => new UnableToQuery({}) }))),
    )
  })

  it.effect.prop('when the user is not logged in', [fc.supportedLocale()], ([locale]) =>
    Effect.gen(function* () {
      const runtime = yield* Effect.context<Prereviewers>()

      const actual = yield* Effect.promise(_.connectOrcid({ locale })({ runtime }))

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: format(connectOrcidMatch.formatter, {}),
      })
    }).pipe(Effect.provide(Layer.mock(Prereviewers, {}))),
  )
})
