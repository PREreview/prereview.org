import { Effect, Option, Redacted } from 'effect'
import { Headers } from 'effect/http'
import { Orcid } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalApis/Orcid/Search/CreateRequest.ts'
import { describe, expect, it } from '../../../vitest.ts'
import * as fc from '../fc.ts'

describe('CreateRequest', () => {
  it.effect.prop(
    'creates a GET request',
    [fc.orcidApi(), fc.string(), fc.integer({ min: 0 }), fc.integer({ min: 1, max: 1000 })],
    ([orcidApi, query, start, rows]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(query, { start, rows })

        expect(actual.method).toStrictEqual('GET')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the URL',
    [fc.orcidApi(), fc.string(), fc.integer({ min: 0 }), fc.integer({ min: 1, max: 1000 })],
    ([orcidApi, query, start, rows]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(query, { start, rows })

        expect(actual.url).toStrictEqual(`${orcidApi.origin.origin}/v3.0/search/`)
        expect([...actual.urlParams]).toStrictEqual([
          ['q', query],
          ['start', start.toString()],
          ['rows', rows.toString()],
        ])
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  it.effect.prop(
    'sets the Accept header',
    [fc.orcidApi(), fc.string(), fc.integer({ min: 0 }), fc.integer({ min: 1, max: 1000 })],
    ([orcidApi, query, start, rows]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(query, { start, rows })

        expect(actual.headers['accept']).toStrictEqual('application/json')
      }).pipe(Effect.provideService(Orcid.OrcidApi, orcidApi)),
  )

  describe('when there is a token', () => {
    it.effect.prop(
      'sets the Authorization header',
      [fc.origin(), fc.redacted(fc.string()), fc.string()],
      ([origin, token, query]) =>
        Effect.gen(function* () {
          const actual = yield* _.CreateRequest(query, { start: 0, rows: 1000 })

          expect(actual.headers['authorization']).toStrictEqual(`Bearer ${Redacted.value(token)}`)
        }).pipe(Effect.provideService(Orcid.OrcidApi, { origin, token: Option.some(token) })),
    )
  })

  describe("when there isn't a token", () => {
    it.effect.prop('does not set the Authorization header', [fc.origin(), fc.string()], ([origin, query]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(query, { start: 0, rows: 1000 })

        expect(Headers.has(actual.headers, 'authorization')).toBeFalsy()
      }).pipe(Effect.provideService(Orcid.OrcidApi, { origin, token: Option.none() })),
    )
  })
})
