import { UrlParams } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/Ktisis/FindItemByHandle/CreateRequest.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.prop('creates a GET request', [fc.nonEmptyString()], ([handle]) => {
    const actual = _.CreateRequest(handle)

    expect(actual.method).toStrictEqual('GET')
  })

  it('sets the URL', () => {
    const actual = _.CreateRequest('20.500.14279/92388.2')

    expect(actual.url).toStrictEqual('https://ktisis.cut.ac.cy/server/api/pid/find')
    expect(UrlParams.toString(actual.urlParams)).toStrictEqual('id=hdl%3A20.500.14279%2F92388.2')
  })
})
