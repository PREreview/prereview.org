import { Schema } from 'effect'
import { Route, format } from 'fp-ts-routing'
import { KtisisPreprintId } from '../src/Domain/Preprints/index.ts'
import * as _ from '../src/routes.ts'
import * as fc from './fc.ts'
import { describe, expect, it } from './vitest.ts'

describe('PreprintReviews', () => {
  it('uses a Ktisis handle', () => {
    const id = new KtisisPreprintId({ value: '20.500.14279/92388.2' })

    expect(_.PreprintReviews.href({ id })).toStrictEqual('/preprints/hdl-20.500.14279-92388.2')
    expect(Schema.decodeUnknownSync(_.PreprintReviews.schema)({ id: 'hdl-20.500.14279-92388.2' })).toStrictEqual({ id })
  })

  it.prop('round-trips a Ktisis preprint ID', [fc.ktisisPreprintId()], ([id]) => {
    const href = _.PreprintReviews.href({ id })

    expect(
      Schema.decodeUnknownSync(_.PreprintReviews.schema)({ id: decodeURIComponent(href.slice('/preprints/'.length)) }),
    ).toStrictEqual({
      id,
    })
  })
})

describe('PreprintReviews with a mixed-case handle', () => {
  it('keeps the case, as handle suffixes are case-sensitive', () => {
    const id = new KtisisPreprintId({ value: '20.500.14279/AbC' })

    expect(_.PreprintReviews.href({ id })).toStrictEqual('/preprints/hdl-20.500.14279-AbC')
    expect(Schema.decodeUnknownSync(_.PreprintReviews.schema)({ id: 'hdl-20.500.14279-AbC' })).toStrictEqual({ id })
  })
})

describe('writeReviewMatch', () => {
  it('uses a Ktisis handle', () => {
    const id = new KtisisPreprintId({ value: '20.500.14279/92388.2' })

    expect(format(_.writeReviewMatch.formatter, { id })).toStrictEqual(
      '/preprints/hdl-20.500.14279-92388.2/write-a-prereview',
    )
    expect(
      _.writeReviewMatch.parser.run(Route.parse('/preprints/hdl-20.500.14279-92388.2/write-a-prereview')),
    ).toMatchObject({
      _tag: 'Some',
      value: [{ id }, expect.anything()],
    })
  })
})
