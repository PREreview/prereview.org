import { UrlParams } from 'effect/http'
import * as _ from '../../../../src/ExternalApis/Philsci/GetRecord/CreateRequest.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('CreateRequest', () => {
  it.prop('asks for the record in METS', [fc.integer()], ([eprintId]) => {
    const actual = _.CreateRequest(eprintId)

    expect(actual.url).toStrictEqual('https://philsci-archive.pitt.edu/cgi/oai2')
    expect(UrlParams.toString(actual.urlParams)).toStrictEqual(
      `verb=GetRecord&identifier=oai%3Aphilsci-archive.pitt.edu%3A${eprintId}&metadataPrefix=mets`,
    )
  })
})
