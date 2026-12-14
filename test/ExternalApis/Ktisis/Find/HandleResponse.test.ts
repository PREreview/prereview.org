import { Effect, pipe, Result, Schema } from 'effect'
import { HttpClientRequest, HttpClientResponse } from 'effect/http'
import * as fs from 'node:fs'
import * as _ from '../../../../src/ExternalApis/Ktisis/Find/HandleResponse.ts'
import { Item } from '../../../../src/ExternalApis/Ktisis/Item.ts'
import * as StatusCodes from '../../../../src/StatusCodes.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('HandleResponse', () => {
  describe('with a 200 status code', () => {
    it.effect.prop(
      'decodes every item',
      [
        fc.httpClientResponse({
          body: fc.fileInDirectory('test/ExternalApis/Ktisis/ItemSamples'),
          status: fc.constant(StatusCodes.OK),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.result(_.HandleResponse(response))

          expect(actual).toStrictEqual(Result.succeed(expect.anything()))
        }),
    )

    it.effect('decodes an item', () =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.HandleResponse(sample('preprint')), Effect.filterOrFail(Schema.is(Item)))

        expect(actual.handle).toStrictEqual('20.500.14279/94959')
        expect(actual.withdrawn).toStrictEqual(false)
        expect(actual.metadata['dc.title']).toStrictEqual([{ value: 'Do transformative agreements boost open access' }])
        expect(actual.metadata['dc.contributor.author']).toStrictEqual([{ value: 'Zervas, Marios' }])
        expect(actual.metadata['cris.virtual.orcid']).toStrictEqual([{ value: '0000-0002-4466-7910' }])
        expect(actual.metadata['dc.date.issued']).toStrictEqual([{ value: 2025 }])
        expect(actual.metadata['dc.type']).toStrictEqual([{ value: 'preprint' }])
      }),
    )

    it.effect('decodes an item where an author has no ORCID iD', () =>
      Effect.gen(function* () {
        const actual = yield* pipe(_.HandleResponse(sample('article')), Effect.filterOrFail(Schema.is(Item)))

        expect(actual.metadata['cris.virtual.orcid']).toStrictEqual([
          { value: '0000-0003-2708-1851' },
          { value: '#PLACEHOLDER_PARENT_METADATA_VALUE#' },
          { value: '0000-0002-7439-1492' },
          { value: '0000-0001-7730-940X' },
        ])
        expect(actual.metadata['dc.description.abstract']).toStrictEqual([])
      }),
    )

    it.effect.each(['collection', 'community'] as const)('decodes a %s', type =>
      Effect.gen(function* () {
        const actual = yield* _.HandleResponse(notItemSample(type))

        expect(actual).toStrictEqual({ type })
      }),
    )

    it.effect.prop(
      'with an unknown JSON body',
      [fc.httpClientResponse({ json: fc.json(), status: fc.constant(StatusCodes.OK) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('DSpaceObjectIsUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'SchemaError' })
        }),
    )

    it.effect.prop(
      'with a body that is not JSON',
      [fc.httpClientResponse({ status: fc.constant(StatusCodes.OK), body: fc.lorem() })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('DSpaceObjectIsUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'DecodeError', response } })
        }),
    )
  })

  describe('with a 404 status code', () => {
    it.effect.prop(
      'returns an error',
      [fc.httpClientResponse({ status: fc.constant(StatusCodes.NotFound) })],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('DSpaceObjectIsNotFound')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })

  describe('with another status code', () => {
    it.effect.prop(
      'returns an error',
      [
        fc.httpClientResponse({
          status: fc.statusCode().filter(status => ![StatusCodes.OK, StatusCodes.NotFound].includes(status)),
        }),
      ],
      ([response]) =>
        Effect.gen(function* () {
          const actual = yield* Effect.flip(_.HandleResponse(response))

          expect(actual._tag).toStrictEqual('DSpaceObjectIsUnavailable')
          expect(actual.cause).toMatchObject({ _tag: 'HttpClientError', reason: { _tag: 'StatusCodeError', response } })
        }),
    )
  })
})

const sample = (name: string) =>
  HttpClientResponse.fromWeb(
    HttpClientRequest.get('https://ktisis.cut.ac.cy/server/api/pid/find?id=hdl%3A20.500.14279%2F94959'),
    new Response(fs.readFileSync(`test/ExternalApis/Ktisis/ItemSamples/${name}.json`), { status: StatusCodes.OK }),
  )

const notItemSample = (name: string) =>
  HttpClientResponse.fromWeb(
    HttpClientRequest.get('https://ktisis.cut.ac.cy/server/api/pid/find?id=hdl%3A20.500.14279%2F19515'),
    new Response(fs.readFileSync(`test/ExternalApis/Ktisis/NotItemSamples/${name}.json`), { status: StatusCodes.OK }),
  )
