import { Effect, Predicate, Result } from 'effect'
import { HttpClientRequest, HttpClientResponse } from 'effect/http'
import * as fs from 'node:fs'
import * as _ from '../../../../src/ExternalApis/Orcid/GetPeerReviews/HandleResponse.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('HandleResponse', () => {
  describe('with a 200 status code', () => {
    describe('with a decodable body', () => {
      it.effect.prop(
        'decodes the response',
        [
          fc.httpClientResponse({
            body: fc.fileInDirectory('test/ExternalApis/Orcid/PeerReviewsSamples'),
            status: fc.constant(StatusCodes.OK),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.result(_.HandleResponse(response))

            expect(actual).toStrictEqual(Result.succeed(expect.anything()))
          }),
      )
    })

    it.effect('decodes when each peer review was created', () =>
      Effect.gen(function* () {
        const response = HttpClientResponse.fromWeb(
          HttpClientRequest.get('https://api.orcid.org/v3.0/0000-0001-8511-8689/peer-reviews'),
          new Response(fs.readFileSync('test/ExternalApis/Orcid/PeerReviewsSamples/prereview-peer-reviews.json')),
        )

        const actual = yield* _.HandleResponse(response)

        expect(actual.group[0]?.peerReviewGroup[0]?.peerReviewSummary[0]).toMatchObject({
          putCode: 21947818,
          createdDate: Temporal.Instant.fromEpochMilliseconds(1755510824771),
        })
      }),
    )

    describe('with an unknown JSON body', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            json: fc.json().filter(Predicate.not(Predicate.hasProperty('group'))),
            status: fc.constant(StatusCodes.OK),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('PeerReviewsAreUnavailable')
            expect(actual.cause).toMatchObject({ _tag: 'SchemaError' })
          }),
      )
    })

    describe('with an unknown body', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            status: fc.constant(StatusCodes.OK),
            body: fc.lorem(),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('PeerReviewsAreUnavailable')
            expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'DecodeError', response } })
          }),
      )
    })
  })

  describe.each([
    ['401', StatusCodes.Unauthorized, 'PeerReviewsAreUnauthorized'],
    ['403', StatusCodes.Forbidden, 'PeerReviewsAreUnauthorized'],
    ['404', StatusCodes.NotFound, 'PeerReviewsAreNotFound'],
    ['409', StatusCodes.Conflict, 'PeerReviewsAreInaccessible'],
  ] as const)('with a %s status code', (_name, status, expected) => {
    it.effect.prop('returns an error', [fc.httpClientResponse({ status: fc.constant(status) })], ([response]) =>
      Effect.gen(function* () {
        const actual = yield* Effect.flip(_.HandleResponse(response))

        expect(actual._tag).toStrictEqual(expected)
        expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
      }),
    )
  })

  describe('with another status code', () => {
    it.effect.prop(
      'returns an error',
      [
        fc.httpClientResponse({
          status: fc
            .statusCode()
            .filter(
              status =>
                ![
                  StatusCodes.OK,
                  StatusCodes.Unauthorized,
                  StatusCodes.Forbidden,
                  StatusCodes.NotFound,
                  StatusCodes.Conflict,
                ].includes(status),
            ),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('PeerReviewsAreUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })
})
