import { Effect } from 'effect'
import { HttpBody, UrlParams } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/CoarNotify/SendMessage/CreateRequest.ts'
import { CoarNotify } from '../../../../src/ExternalApis/index.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.effect.prop('creates a POST request', [fc.coarNotifyMessage()], ([message]) =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRequest(message)

      expect(actual.method).toStrictEqual('POST')
    }),
  )

  it.effect.prop('sets the URL', [fc.coarNotifyMessage()], ([message]) =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRequest(message)

      expect(actual.url).toStrictEqual(`${message.target.inbox.origin}${message.target.inbox.pathname}`)
      expect(actual.urlParams).toStrictEqual(UrlParams.fromInput(message.target.inbox.searchParams))
    }),
  )

  it.effect.prop('sets the body', [fc.coarNotifyMessage()], ([message]) =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRequest(message)

      const expected = yield* HttpBody.jsonSchema(CoarNotify.MessageSchema)(message, 'application/ld+json')

      expect(actual.body).toStrictEqual(expected)
    }),
  )

  it.effect.prop('sets the content type', [fc.coarNotifyMessage()], ([message]) =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRequest(message)

      expect(actual.headers['content-type']).toStrictEqual('application/ld+json')
    }),
  )

  it.effect.prop(
    'sets a different content type',
    [fc.coarNotifyMessage(), fc.constantFrom('application/ld+json', 'application/json')],
    ([message, contentType]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest(message, { contentType })

        expect(actual.headers['content-type']).toStrictEqual(contentType)
      }),
  )
})
