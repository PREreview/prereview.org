import { Effect, Option, Predicate, Result, Schema } from 'effect'
import * as _ from '../../src/types/Handle.ts'
import * as fc from '../fc.ts'
import { describe, expect, it } from '../vitest.ts'

describe('isHandle', () => {
  it.prop('with a handle', [fc.handle()], ([handle]) => {
    expect(_.isHandle(handle)).toBe(true)
  })

  it.each(['1721.1/.a', '1721.1/..a', '1721.1/./a', '1721.1/../a'])('with a handle containing dots (%s)', value => {
    expect(_.isHandle(value)).toBe(true)
  })

  it.each([
    '20.500.14279',
    '/94959',
    '20.500.14279/',
    '20.500 14279/94959',
    '20.500.14279/949 59',
    123,
    '1721.1/.',
    '1721.1/..',
    './94959',
    '../94959',
  ])('with a non-handle (%s)', value => {
    expect(_.isHandle(value)).toBe(false)
  })
})

describe('parse', () => {
  it.prop('with a plain handle', [fc.handle()], ([handle]) => {
    expect(_.parse(handle)).toStrictEqual(Option.some(handle))
  })

  it.prop('with an hdl: prefix', [fc.handle()], ([handle]) => {
    expect(_.parse(`hdl:${handle}`)).toStrictEqual(Option.some(handle))
  })

  it.prop('with an info:hdl/ prefix', [fc.handle()], ([handle]) => {
    expect(_.parse(`info:hdl/${handle}`)).toStrictEqual(Option.some(handle))
  })

  it.prop('with a Handle.Net URL', [fc.handle()], ([handle]) => {
    expect(_.parse(_.toUrl(handle).href)).toStrictEqual(Option.some(handle))
  })

  it.each([
    [' 20.500.14279/94959 ', '20.500.14279/94959'], // spaces
    ['HDL:20.500.14279/94959', '20.500.14279/94959'], // uppercase prefix
    ['INFO:HDL/20.500.14279/94959', '20.500.14279/94959'], // uppercase prefix
    ['http://hdl.handle.net/20.500.14279/94959', '20.500.14279/94959'], // http
  ])('with %s', (input, expected) => {
    expect(_.parse(input)).toStrictEqual(Option.some(expected))
  })

  it.each([
    '',
    'hdl:',
    'info:hdl/',
    '20.500.14279',
    'hdl:20.500.14279',
    'https://hdl.handle.net/20.500.14279',
    'https://example.com/20.500.14279/94959',
  ])('with a non-handle (%s)', input => {
    expect(_.parse(input)).toStrictEqual(Option.none())
  })
})

describe('getPrefix', () => {
  it.prop('returns the prefix', [fc.handlePrefix(), fc.handle()], ([prefix, handle]) => {
    const withPrefix = `${prefix}/${handle.slice(handle.indexOf('/') + 1)}` as _.Handle

    expect(_.getPrefix(withPrefix)).toStrictEqual(prefix)
  })
})

describe('hasPrefix', () => {
  it('with a matching prefix', () => {
    expect(_.hasPrefix('20.500.14279')('20.500.14279/94959' as _.Handle)).toBe(true)
  })

  it('with a different prefix', () => {
    expect(_.hasPrefix('20.500.14279')('20.500.12345/94959' as _.Handle)).toBe(false)
  })
})

describe('PrefixHandleSchema', () => {
  it('decodes a handle with the prefix', () => {
    const actual = Schema.decodeUnknownResult(_.PrefixHandleSchema('20.500.14279'))('20.500.14279/92388.2')

    expect(actual).toStrictEqual(Result.succeed('20.500.14279/92388.2'))
  })

  it('rejects a handle with another prefix', () => {
    const actual = Schema.decodeUnknownResult(_.PrefixHandleSchema('20.500.14279'))('1721.1/12345')

    expect(actual).toStrictEqual(Result.fail(expect.anything()))
  })

  it('knows its prefixes', () => {
    expect(_.PrefixHandleSchema('20.500.14279').prefixes).toStrictEqual(['20.500.14279'])
  })
})

describe('toUrl', () => {
  it('uses the Handle.Net proxy', () => {
    expect(_.toUrl('20.500.14279/92388.2' as _.Handle)).toStrictEqual(
      new URL('https://hdl.handle.net/20.500.14279/92388.2'),
    )
  })

  it.each([
    ['1721.1/./a', 'https://hdl.handle.net/1721.1/.%2Fa'],
    ['1721.1/../a', 'https://hdl.handle.net/1721.1/..%2Fa'],
  ])('encodes the slash after a dot segment (%s)', (handle, url) => {
    expect(_.toUrl(handle as _.Handle).href).toStrictEqual(url)
  })

  it('encodes characters that are special in URLs', () => {
    expect(_.toUrl('1721.1/a?b#c' as _.Handle).href).toStrictEqual('https://hdl.handle.net/1721.1/a%3Fb%23c')
  })
})

describe('HandleFromPrefixedStringSchema', () => {
  describe('decode', () => {
    it.effect.prop('with a prefixed handle', [fc.handle()], ([handle]) =>
      Effect.gen(function* () {
        const actual = yield* Schema.decodeEffect(_.HandleFromPrefixedStringSchema)(`hdl:${handle}`)

        expect(actual).toStrictEqual(handle)
      }),
    )

    it.prop('without the prefix', [fc.handle()], ([handle]) => {
      const actual = Schema.decodeUnknownResult(_.HandleFromPrefixedStringSchema)(handle)

      expect(actual).toStrictEqual(Result.fail(expect.anything()))
    })

    it.prop('with a prefixed non-handle', [fc.string().filter(Predicate.not(_.isHandle))], ([value]) => {
      const actual = Schema.decodeResult(_.HandleFromPrefixedStringSchema)(`hdl:${value}`)

      expect(actual).toStrictEqual(Result.fail(expect.anything()))
    })
  })

  it.effect.prop('encode', [fc.handle()], ([handle]) =>
    Effect.gen(function* () {
      const actual = yield* Schema.encodeEffect(_.HandleFromPrefixedStringSchema)(handle)

      expect(actual).toStrictEqual(`hdl:${handle}`)
    }),
  )
})

describe('HandleFromUrlSchema', () => {
  describe('decode', () => {
    it.effect.prop('round-trips a handle', [fc.handle()], ([handle]) =>
      Effect.gen(function* () {
        const actual = yield* Schema.decodeEffect(_.HandleFromUrlSchema)(_.toUrl(handle).href)

        expect(actual).toStrictEqual(handle)
      }),
    )

    it.each(['https://hdl.handle.net/20.500.14279/94959', 'http://hdl.handle.net/20.500.14279/94959'])(
      'with a Handle.Net URL (%s)',
      url => {
        const actual = Schema.decodeUnknownResult(_.HandleFromUrlSchema)(url)

        expect(actual).toStrictEqual(Result.succeed('20.500.14279/94959'))
      },
    )

    it.each([
      'https://example.com/20.500.14279/94959',
      'https://hdl.handle.net/20.500.14279',
      'https://ktisis.cut.ac.cy/handle/20.500.14279/94959',
    ])('with another URL (%s)', url => {
      const actual = Schema.decodeUnknownResult(_.HandleFromUrlSchema)(url)

      expect(actual).toStrictEqual(Result.fail(expect.anything()))
    })
  })

  it.effect.prop('encode', [fc.handle()], ([handle]) =>
    Effect.gen(function* () {
      const actual = yield* Schema.encodeEffect(_.HandleFromUrlSchema)(handle)

      expect(actual).toStrictEqual(_.toUrl(handle).href)
    }),
  )
})

describe('HandleEquivalence', () => {
  it.prop('with the same handle', [fc.handle()], ([handle]) => {
    expect(_.HandleEquivalence(handle, handle)).toBe(true)
  })

  it('ignores the case of the prefix', () => {
    expect(_.HandleEquivalence('cnri.dlib/July95' as _.Handle, 'CNRI.DLIB/July95' as _.Handle)).toBe(true)
  })

  it('respects the case of the suffix', () => {
    expect(_.HandleEquivalence('cnri.dlib/July95' as _.Handle, 'cnri.dlib/july95' as _.Handle)).toBe(false)
  })

  it.prop(
    'with different handles',
    [fc.tuple(fc.handle(), fc.handle()).filter(([a, b]) => a.toLowerCase() !== b.toLowerCase())],
    ([[a, b]]) => {
      expect(_.HandleEquivalence(a, b)).toBe(false)
    },
  )
})
