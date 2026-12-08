import { Effect, Predicate, Result, Schema } from 'effect'
import * as _ from '../../src/types/Doi.ts'
import * as fc from '../fc.ts'
import { describe, expect, it } from '../vitest.ts'

describe('DoiFromPrefixedStringSchema', () => {
  describe('decode', () => {
    it.effect.prop('with a prefixed DOI', [fc.doi()], ([doi]) =>
      Effect.gen(function* () {
        const actual = yield* Schema.decodeEffect(_.DoiFromPrefixedStringSchema)(`doi:${doi}`)

        expect(actual).toStrictEqual(doi)
      }),
    )

    it.prop('without the prefix', [fc.doi()], ([doi]) => {
      const actual = Schema.decodeUnknownResult(_.DoiFromPrefixedStringSchema)(doi)

      expect(actual).toStrictEqual(Result.fail(expect.anything()))
    })

    it.prop('with a prefixed non-DOI', [fc.string().filter(Predicate.not(_.isDoi))], ([value]) => {
      const actual = Schema.decodeResult(_.DoiFromPrefixedStringSchema)(`doi:${value}`)

      expect(actual).toStrictEqual(Result.fail(expect.anything()))
    })
  })

  it.effect.prop('encode', [fc.doi()], ([doi]) =>
    Effect.gen(function* () {
      const actual = yield* Schema.encodeEffect(_.DoiFromPrefixedStringSchema)(doi)

      expect(actual).toStrictEqual(`doi:${doi}`)
    }),
  )
})
