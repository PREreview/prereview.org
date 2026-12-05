import { UrlParams } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/OpenAlex/GetTopicsForText/CreateRequest.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.prop('creates a GET request', [fc.string(), fc.option(fc.string(), { nil: undefined })], ([title, abstract]) => {
    const actual = _.CreateRequest({ title, abstract })

    expect(actual.method).toStrictEqual('GET')
  })

  it.prop('sets the URL', [fc.string(), fc.option(fc.string(), { nil: undefined })], ([title, abstract]) => {
    const actual = _.CreateRequest({ title, abstract })

    expect(actual.url).toStrictEqual('https://api.openalex.org/text/topics')
  })

  describe('with an abstract', () => {
    it.prop('sets the title and abstract', [fc.string(), fc.string()], ([title, abstract]) => {
      const actual = _.CreateRequest({ title, abstract })

      expect(actual.urlParams).toStrictEqual(UrlParams.fromInput({ title, abstract }))
    })
  })

  describe('without an abstract', () => {
    it.prop('sets the title', [fc.string()], ([title]) => {
      const actual = _.CreateRequest({ title })

      expect(actual.urlParams).toStrictEqual(UrlParams.fromInput({ title }))
    })
  })
})
