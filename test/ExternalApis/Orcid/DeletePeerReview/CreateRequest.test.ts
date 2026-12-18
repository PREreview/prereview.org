import { Effect, Redacted, Tuple } from 'effect'
import { Orcid } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalApis/Orcid/DeletePeerReview/CreateRequest.ts'
import { describe, expect, it } from '../../../vitest.ts'
import * as fc from '../fc.ts'

describe('CreateRequest', () => {
  it.effect.prop(
    'creates a DELETE request',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode)

        expect(actual.method).toStrictEqual('DELETE')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the URL',
    [
      fc
        .tuple(fc.orcidApi(), fc.orcidId(), fc.integer({ min: 1 }))
        .map(([orcidApi, orcidId, putCode]) =>
          Tuple.make(orcidApi, orcidId, putCode, `${orcidApi.origin.origin}/v3.0/${orcidId}/peer-review/${putCode}`),
        ),
      fc.redacted(fc.string()),
    ],
    ([[orcidApi, orcidId, putCode, expected], accessToken]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode)

        expect(actual.url).toStrictEqual(expected)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the Accept header',
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode)

        expect(actual.headers['accept']).toStrictEqual('application/json')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    "sets the Authorization header to the PREreviewer's access token",
    [fc.orcidApi(), fc.orcidId(), fc.redacted(fc.string()), fc.integer({ min: 1 })],
    ([orcidApi, orcidId, accessToken, putCode]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(orcidId, accessToken, putCode)

        expect(actual.headers['authorization']).toStrictEqual(`Bearer ${Redacted.value(accessToken)}`)
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )
})
