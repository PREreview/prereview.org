import { Effect } from 'effect'
import { format } from 'fp-ts-routing'
import * as TE from 'fp-ts/lib/TaskEither.js'
import type { DeleteOrcidTokenEnv, GetOrcidTokenEnv } from '../../../src/orcid-token.ts'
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
          [fc.user(), fc.supportedLocale(), fc.orcidToken()],
          ([user, locale, orcidToken]) =>
            Effect.gen(function* () {
              const deleteOrcidToken = vi.fn<DeleteOrcidTokenEnv['deleteOrcidToken']>(() => TE.right(undefined))

              const actual = yield* Effect.promise(
                _.disconnectOrcid({ locale, method: 'POST', user })({
                  deleteOrcidToken,
                  getOrcidToken: () => TE.right(orcidToken),
                }),
              )

              expect(actual).toStrictEqual({
                _tag: 'FlashMessageResponse',
                location: format(myDetailsMatch.formatter, {}),
                message: 'orcid-disconnected',
              })
              expect(deleteOrcidToken).toHaveBeenCalledWith(user.orcid)
            }),
        )

        it.effect.prop(
          "when the token can't be deleted",
          [fc.user(), fc.supportedLocale(), fc.orcidToken()],
          ([user, locale, orcidToken]) =>
            Effect.gen(function* () {
              const actual = yield* Effect.promise(
                _.disconnectOrcid({ locale, method: 'POST', user })({
                  deleteOrcidToken: () => TE.left('unavailable'),
                  getOrcidToken: () => TE.right(orcidToken),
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
            }),
        )
      })

      it.effect.prop(
        'when the form is ready',
        [fc.user(), fc.supportedLocale(), fc.string().filter(string => string !== 'POST'), fc.orcidToken()],
        ([user, locale, method, orcidToken]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.promise(
              _.disconnectOrcid({ locale, method, user })({
                deleteOrcidToken: shouldNotBeCalled,
                getOrcidToken: () => TE.right(orcidToken),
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
          }),
      )
    })

    it.effect.prop(
      'when ORCID is not already connected',
      [fc.user(), fc.supportedLocale(), fc.string()],
      ([user, locale, method]) =>
        Effect.gen(function* () {
          const getOrcidToken = vi.fn<GetOrcidTokenEnv['getOrcidToken']>(() => TE.left('not-found'))

          const actual = yield* Effect.promise(
            _.disconnectOrcid({ locale, method, user })({
              deleteOrcidToken: shouldNotBeCalled,
              getOrcidToken,
            }),
          )

          expect(actual).toStrictEqual({
            _tag: 'RedirectResponse',
            status: StatusCodes.SeeOther,
            location: format(myDetailsMatch.formatter, {}),
          })
          expect(getOrcidToken).toHaveBeenCalledWith(user.orcid)
        }),
    )

    it.effect.prop(
      "when we can't load the ORCID token",
      [fc.user(), fc.supportedLocale(), fc.string()],
      ([user, locale, method]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.promise(
            _.disconnectOrcid({ locale, method, user })({
              deleteOrcidToken: shouldNotBeCalled,
              getOrcidToken: () => TE.left('unavailable'),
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
        }),
    )
  })

  it.effect.prop('when the user is not logged in', [fc.supportedLocale(), fc.string()], ([locale, method]) =>
    Effect.gen(function* () {
      const actual = yield* Effect.promise(
        _.disconnectOrcid({ locale, method })({
          deleteOrcidToken: shouldNotBeCalled,
          getOrcidToken: shouldNotBeCalled,
        }),
      )

      expect(actual).toStrictEqual({
        _tag: 'LogInResponse',
        location: format(disconnectOrcidMatch.formatter, {}),
      })
    }),
  )
})
