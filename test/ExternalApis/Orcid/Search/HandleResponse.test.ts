import { Effect, Predicate, Result } from 'effect'
import { HttpClientRequest, HttpClientResponse } from 'effect/http'
import * as fs from 'node:fs'
import * as _ from '../../../../src/ExternalApis/Orcid/Search/HandleResponse.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import { OrcidId } from '../../../../src/types/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

const responseFromSample = (sample: string) =>
  HttpClientResponse.fromWeb(
    HttpClientRequest.get('https://api.orcid.org/v3.0/search/'),
    new Response(fs.readFileSync(`test/ExternalApis/Orcid/SearchSamples/${sample}`)),
  )

describe('HandleResponse', () => {
  describe('with a 200 status code', () => {
    it.effect.prop(
      'decodes the response',
      [
        fc.httpClientResponse({
          body: fc.fileInDirectory('test/ExternalApis/Orcid/SearchSamples'),
          status: fc.constant(StatusCodes.OK),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.result(_.HandleResponse(response))

          expect(actual).toStrictEqual(Result.succeed(expect.anything()))
        }),
    )

    it.effect('with results', () =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(responseFromSample('results.json'))

        expect(actual).toStrictEqual({
          numFound: 235,
          orcidIds: [OrcidId.OrcidId('0000-0002-1825-0097'), OrcidId.OrcidId('0000-0002-6109-0367')],
        })
      }),
    )

    it.effect('without results', () =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(responseFromSample('no-results.json'))

        expect(actual).toStrictEqual({ numFound: 0, orcidIds: [] })
      }),
    )

    describe('with an unknown JSON body', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            json: fc.json().filter(Predicate.not(Predicate.hasProperty('num-found'))),
            status: fc.constant(StatusCodes.OK),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('SearchResultsAreUnavailable')
          }),
      )
    })
  })

  describe('with another status code', () => {
    it.effect.prop(
      'returns an error',
      [fc.httpClientResponse({ status: fc.statusCode().filter(status => status !== StatusCodes.OK) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('SearchResultsAreUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })
})
