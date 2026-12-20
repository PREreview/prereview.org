import { Effect, Option, Redacted, Tuple } from 'effect'
import { Headers } from 'effect/http'
import { Orcid } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalApis/Orcid/GetPeerReviews/CreateRequest.ts'
import { OrcidId } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'
import * as fc from '../fc.ts'

describe('CreateRequest', () => {
  it.effect.prop(
    'creates a GET request',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string())],
    ([orcidApi, orcidId, accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken)

        expect(actual.method).toStrictEqual('GET')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the URL',
    [
      fc
        .tuple(fc.orcidApi(), fc.orcidId())
        .map(([orcidApi, orcidId]) =>
          Tuple.make(orcidApi, orcidId, `${orcidApi.origin.origin}/v3.0/${orcidId}/peer-reviews`),
        ),
      fc.redacted(fc.string()),
    ],
    ([[orcidApi, orcidId, expected], accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken)

        expect(actual.url).toStrictEqual(expected)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
    {
      fastCheck: {
        examples: [
          [
            [
              { origin: new URL('https://api.orcid.org/'), token: Option.none() },
              OrcidId.OrcidId('0000-0003-4921-6155'),
              'https://api.orcid.org/v3.0/0000-0003-4921-6155/peer-reviews',
            ],
            Redacted.make('token'),
          ],
        ],
      },
    },
  )

  it.effect.prop(
    'sets the Accept header',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string())],
    ([orcidApi, orcidId, accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken)

        expect(actual.headers['accept']).toStrictEqual('application/json')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    "sets the Authorization header to the PREreviewer's access token",
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string())],
    ([orcidApi, orcidId, accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken)

        expect(actual.headers['authorization']).toStrictEqual(`Bearer ${Redacted.value(accessToken)}`)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  describe("without the PREreviewer's access token", () => {
    it.effect.prop(
      'sets the Authorization header to our token',
      [fc.origin(), fc.redacted(fc.string()), fc.orcidId()],
      ([origin, token, orcidId]) =>
        Effect.gen(function* () {
          const actual = yield* _.CreateRequest(orcidId)

          expect(actual.headers['authorization']).toStrictEqual(`Bearer ${Redacted.value(token)}`)
        }).pipe(Effect.provideService(Orcid.OrcidApi, { origin, token: Option.some(token) })),
    )

    it.effect.prop(
      "when we don't have a token, doesn't set the Authorization header",
      [fc.origin(), fc.orcidId()],
      ([origin, orcidId]) =>
        Effect.gen(function* () {
          const actual = yield* _.CreateRequest(orcidId)

          expect(Headers.has(actual.headers, 'authorization')).toBeFalsy()
        }).pipe(Effect.provideService(Orcid.OrcidApi, { origin, token: Option.none() })),
    )
  })

  it.effect.prop(
    "doesn't allow the response to be cached",
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string())],
    ([orcidApi, orcidId, accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken)

        expect(actual.headers['cache-control']).toStrictEqual('no-store')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )
})
