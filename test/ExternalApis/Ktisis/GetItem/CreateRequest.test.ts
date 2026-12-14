import { UrlParams } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/Ktisis/GetItem/CreateRequest.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.prop('creates a GET request', [fc.uuid()], ([id]) => {
    const actual = _.CreateRequest(id)

    expect(actual.method).toStrictEqual('GET')
  })

  it('sets the URL', () => {
    const actual = _.CreateRequest('248c1631-2416-4bcd-9052-6ee27d935824')

    expect(actual.url).toStrictEqual(
      'https://ktisis.cut.ac.cy/server/api/core/items/248c1631-2416-4bcd-9052-6ee27d935824',
    )
    expect(actual.urlParams).toStrictEqual(UrlParams.empty)
  })
})
