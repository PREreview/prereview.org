import { Effect } from 'effect'
import { HttpBody } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/OpenAlex/GetTopicsForText/CreateRequest.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.effect.prop(
    'creates a POST request',
    [fc.string(), fc.option(fc.string(), { nil: undefined })],
    ([title, abstract]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest({ title, abstract })

        expect(actual.method).toStrictEqual('POST')
      }),
  )

  it.effect.prop('sets the URL', [fc.string(), fc.option(fc.string(), { nil: undefined })], ([title, abstract]) =>
    Effect.gen(function* () {
      const actual = yield* _.CreateRequest({ title, abstract })

      expect(actual.url).toStrictEqual('https://api.openalex.org/text/topics')
    }),
  )

  describe('with an abstract', () => {
    it.effect.prop('sets the title and abstract', [fc.string(), fc.string()], ([title, abstract]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest({ title, abstract })

        expect(actual.body).toStrictEqual(HttpBody.jsonUnsafe({ title, abstract }))
      }),
    )
  })

  describe('without an abstract', () => {
    it.effect.prop('sets the title', [fc.string()], ([title]) =>
      Effect.gen(function* () {
        const actual = yield* _.CreateRequest({ title })

        expect(actual.body).toStrictEqual(HttpBody.jsonUnsafe({ title }))
      }),
    )
  })
})
