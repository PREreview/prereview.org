import { Effect, Layer } from 'effect'
import { format } from 'fp-ts-routing'
import * as TE from 'fp-ts/lib/TaskEither.js'
import { UnableToQuery } from '../../../src/Domain/Events/Queries.ts'
import { OrcidRecordHasNeverBeenConnected } from '../../../src/Domain/Prereviewers/GetOrcidRecordConnection/index.ts'
import { Prereviewers } from '../../../src/Domain/Prereviewers/index.ts'
import type { DeleteOrcidTokenEnv } from '../../../src/orcid-token.ts'
import { disconnectOrcidMatch, myDetailsMatch } from '../../../src/routes.ts'
import * as StatusCodes from '../../../src/StatusCodes.ts'
import * as _ from '../../../src/WebApp/connect-orcid/disconnect-orcid.ts'
import * as fc from '../../fc.ts'
import { shouldNotBeCalled } from '../../should-not-be-called.ts'
import { describe, expect, it, vi } from '../../vitest.ts'

describe('disconnectOrcid', () => {
  describe('when the user is logged in', () => {
    describe('when ORCID is connected', () => {
      describe('when the form is submitted', () => {
        it.effect.prop(
          "when the token can be deleted, it isn't revoked",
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
              const deleteOrcidToken = vi.fn<DeleteOrcidTokenEnv['deleteOrcidToken']>(() => TE.right(undefined))

              const runtime = yield* Effect.context<Prereviewers>()

              const actual = yield* Effect.promise(
                _.disconnectOrcid({ locale, method: 'POST', user })({
                  deleteOrcidToken,
                  runtime,
                }),
              )

              expect(actual).toStrictEqual({
                _tag: 'FlashMessageResponse',
                location: format(myDetailsMatch.formatter, {}),
                message: 'orcid-disconnected',
              })
              expect(deleteOrcidToken).toHaveBeenCalledWith(user.orcid)
            }).pipe(
              Effect.provide(
                Layer.mock(Prereviewers, { getOrcidRecordConnection: () => Effect.succeed(orcidConnection) }),
              ),
            ),
        )

        it.effect.prop(
          "when the token can't be deleted",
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

              const actual = yield* Effect.promise(
                _.disconnectOrcid({ locale, method: 'POST', user })({
                  deleteOrcidToken: () => TE.left('unavailable'),
                  runtime,
                }),
              )

              expect(actual).toStrictEqual({
                _tag: 'PageResponse',
                status: StatusCodes.ServiceUnavailable,
                title: expect.anything(),
                main: expect.anything(),
                skipToLabel: 'main',
                js: [],
              })
            }).pipe(
              Effect.provide(
                Layer.mock(Prereviewers, { getOrcidRecordConnection: () => Effect.succeed(orcidConnection) }),
              ),
            ),
        )
      })

      it.effect.prop(
        'when the form is ready',
        [
          fc.user(),
          fc.supportedLocale(),
          fc.string().filter(string => string !== 'POST'),
          fc.record({
            _tag: fc.constant('Connected'),
            scopes: fc.hashSet(fc.nonEmptyString()),
            accessToken: fc.redacted(fc.nonEmptyString()),
          }),
        ],
        ([user, locale, method, orcidConnection]) =>
          Effect.gen(function* () {
            const runtime = yield* Effect.context<Prereviewers>()

            const actual = yield* Effect.promise(
              _.disconnectOrcid({ locale, method, user })({
                deleteOrcidToken: shouldNotBeCalled,
                runtime,
              }),
            )

            expect(actual).toStrictEqual({
              _tag: 'PageResponse',
              canonical: format(disconnectOrcidMatch.formatter, {}),
              status: StatusCodes.OK,
              title: expect.anything(),
              main: expect.anything(),
              skipToLabel: 'form',
              js: [],
            })
          }).pipe(
            Effect.provide(
              Layer.mock(Prereviewers, { getOrcidRecordConnection: () => Effect.succeed(orcidConnection) }),
            ),
          ),
      )
    })

    it.effect.prop(
      'when ORCID is not already connected',
      [
        fc.user(),
        fc.supportedLocale(),
        fc.string(),
        fc.either(
          fc.constant(new OrcidRecordHasNeverBeenConnected()),
          fc.record({ _tag: fc.constant('Disconnected'), accessToken: fc.redacted(fc.nonEmptyString()) }),
        ),
      ],
      ([user, locale, method, orcidConnection]) =>
        Effect.gen(function* () {
          const getOrcidRecordConnection = vi.fn<typeof Prereviewers.Service.getOrcidRecordConnection>(() =>
            Effect.fromResult(orcidConnection),
          )

          const runtime = yield* Effect.context<Prereviewers>().pipe(
            Effect.provide(Layer.mock(Prereviewers, { getOrcidRecordConnection })),
          )

          const actual = yield* Effect.promise(
            _.disconnectOrcid({ locale, method, user })({
              deleteOrcidToken: shouldNotBeCalled,
              runtime,
            }),
          )

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(myDetailsMatch.formatter, {}),
          })
          expect(getOrcidRecordConnection).toHaveBeenCalledWith(user.orcid)
        }),
    )

    it.effect.prop(
      "when we can't load the ORCID token",
      [fc.user(), fc.supportedLocale(), fc.string()],
      ([user, locale, method]) =>
        Effect.gen(function* () {
          const runtime = yield* Effect.context<Prereviewers>()

          const actual = yield* Effect.promise(
            _.disconnectOrcid({ locale, method, user })({
              deleteOrcidToken: shouldNotBeCalled,
              runtime,
            }),
          )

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

  it.effect.prop('when the user is not logged in', [fc.supportedLocale(), fc.string()], ([locale, method]) =>
    Effect.gen(function* () {
      const runtime = yield* Effect.context<Prereviewers>()

      const actual = yield* Effect.promise(
        _.disconnectOrcid({ locale, method })({
          deleteOrcidToken: shouldNotBeCalled,
          runtime,
        }),
      )

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: format(disconnectOrcidMatch.formatter, {}),
      })
    }).pipe(Effect.provide(Layer.mock(Prereviewers, {}))),
  )
})
