import { Effect, Result } from 'effect'
import fs from 'node:fs'
import * as _ from '../../../../src/ExternalApis/OpenAlex/GetWork/HandleResponse.ts'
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
            body: fc.fileInDirectory('test/ExternalApis/OpenAlex/WorkSamples'),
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

    it.effect.prop(
      'decodes whether the work has been pulled',
      [
        fc
          .constantFrom(['chemrxiv-withdrawn.json', true] as const, ['chemrxiv.json', false] as const)
          .chain(([sample, isPulled]) =>
            fc.tuple(
              fc.httpClientResponse({
                body: fc.constant(fs.readFileSync(`test/ExternalApis/OpenAlex/WorkSamples/${sample}`)),
                status: fc.constant(StatusCodes.OK),
              }),
              fc.constant(isPulled),
            ),
          ),
      ],
      ([[response, isPulled]]) =>
        Effect.gen(function* () {
          const actual = yield* _.HandleResponse(response)

          expect(actual.is_pulled).toStrictEqual(isPulled)
        }),
    )

    describe('with an unknown JSON body', () => {
      it.effect.prop(
        'returns an error',
        [
          fc.httpClientResponse({
            json: fc.json(),
            status: fc.constant(StatusCodes.OK),
          }),
        ],
        ([response]) =>
          Effect.gen(function* () {
            const actual = yield* Effect.flip(_.HandleResponse(response))

            expect(actual._tag).toStrictEqual('WorkIsUnavailable')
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

            expect(actual._tag).toStrictEqual('WorkIsUnavailable')
            expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'DecodeError', response } })
          }),
      )
    })
  })

  describe('with a 404 status code', () => {
    it.effect.prop(
      'returns an error',
      [fc.httpClientResponse({ status: fc.constant(StatusCodes.NotFound) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('WorkIsNotFound')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })

  describe('with a 410 status code', () => {
    it.effect.prop(
      'returns an error',
      [fc.httpClientResponse({ status: fc.constant(StatusCodes.Gone) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('WorkIsNotFound')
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
            .filter(status => ![StatusCodes.OK, StatusCodes.NotFound, StatusCodes.Gone].includes(status)),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('WorkIsUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })
})
