import { Effect } from 'effect'
import { Crossref } from '../../../../src/ExternalApis/index.ts'
import { LanguageDetection } from '../../../../src/ExternalInteractions/index.ts'
import * as _ from '../../../../src/ExternalInteractions/PreprintData/Crossref/Preprint.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import * as fc from '../../../fc.ts'
import { describe, expect, it } from '../../../vitest.ts'

describe('workToPreprint', () => {
  it.effect.prop(
    'not a preprint',
    [fc.lorem(), fc.option(fc.lorem(), { nil: undefined })],
    ([type, subtype]) =>
      Effect.gen(function* () {
        const work = new Crossref.Work({
          ...stubWork,
          type,
          subtype,
        })

        const actual = yield* Effect.flip(_.workToPreprint(work))

        expect(actual._tag).toStrictEqual('NotAPreprint')
        expect(actual.cause).toStrictEqual({ type, subtype })
      }).pipe(Effect.provide(LanguageDetection.layerCld)),
    {
      fastCheck: {
        examples: [
          ['journal-article', undefined],
          ['posted-content', undefined],
          ['posted-content', 'dissertation'],
          ['posted-content', 'other'],
        ],
      },
    },
  )

  it.effect.prop(
    'not a Crossref preprint ID',
    [fc.oneof(fc.datacitePreprintDoi(), fc.japanLinkCenterPreprintDoi(), fc.nonPreprintDoi())],
    ([doi]) =>
      Effect.gen(function* () {
        const work = new Crossref.Work({
          ...stubWork,
          DOI: doi,
        })

        const actual = yield* Effect.flip(_.workToPreprint(work))

        expect(actual._tag).toStrictEqual('PreprintIsUnavailable')
        expect(actual.cause).toStrictEqual(doi)
      }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect('no authors', () =>
    Effect.gen(function* () {
      const work = new Crossref.Work({
        ...stubWork,
        author: [],
      })

      const actual = yield* Effect.flip(_.workToPreprint(work))

      expect(actual._tag).toStrictEqual('PreprintIsUnavailable')
      expect(actual.cause).toStrictEqual({ author: [] })
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect('a title that starts with "Withdrawn" without being withdrawn', () =>
    Effect.gen(function* () {
      const work = new Crossref.Work({
        ...stubWork,
        title: ['Withdrawn from the world: social isolation in later life'],
      })

      const actual = yield* _.workToPreprint(work)

      expect(actual._tag).toStrictEqual('Preprint')
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect.prop(
    'a notice that it has been withdrawn',
    [fc.constantFrom('retraction', 'removal', 'withdrawal')],
    ([type]) =>
      Effect.gen(function* () {
        const work = new Crossref.Work({
          ...stubWork,
          'updated-by': [{ type }],
        })

        const actual = yield* _.workToPreprint(work)

        expect(actual._tag).toStrictEqual('WithdrawnPreprint')
        expect(actual.title?.text.toString()).toStrictEqual(stubWork.title[0])
      }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect.prop(
    'a notice of another update',
    [fc.constantFrom('correction', 'erratum', 'expression_of_concern', 'new_version')],
    ([type]) =>
      Effect.gen(function* () {
        const work = new Crossref.Work({
          ...stubWork,
          'updated-by': [{ type }],
        })

        const actual = yield* _.workToPreprint(work)

        expect(actual._tag).toStrictEqual('Preprint')
      }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect.each([
    ['WITHDRAWN', undefined],
    ['WITHDRAWN: The title', 'The title'],
    ['Withdrawn: The title', 'The title'],
    ['withdrawn: The title', 'The title'],
    ['WITHDRAWN — The title', 'The title'],
    ['WITHDRAWN – The title', 'The title'],
    ['WITHDRAWN—The title', 'The title'],
    ['Withdrawn - The title', 'The title'],
    ['[WITHDRAWN] The title', 'The title'],
    ['[withdrawn] The title', 'The title'],
    ['(Withdrawn) The title', 'The title'],
    ['[RETRACTED] The title', 'The title'],
    ['[Retracted] The title', 'The title'],
    ['[REMOVED] The title', 'The title'],
    ['RETRACTED: The title', 'The title'],
    ['Retracted: The title', 'The title'],
    ['REMOVED: The title', 'The title'],
    ['REMOVED DUE TO POLICY VIOLATIONS', undefined],
    ['withdrawn', undefined],
    ['Withdraw', undefined],
    ['Removed', undefined],
    ['[WITHDRAWN]', undefined],
    ['Withdrawn preprint', undefined],
  ] as const)('a title marked as withdrawn (%s)', ([title, expected]) =>
    Effect.gen(function* () {
      const work = new Crossref.Work({ ...stubWork, title: [title] })

      const actual = yield* _.workToPreprint(work)

      expect(actual._tag).toStrictEqual('WithdrawnPreprint')
      expect(actual.title?.text.toString()).toStrictEqual(expected)
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect.each([
    ['Withdrawn from the world: social isolation in later life'],
    ['Withdrawal: The title'],
    ['Removed: a novel'],
    ['Retraction notice for an article'],
    ['Removing barriers to open science'],
    ['WITHDRAWNESS'],
    ['Withdrawn-state behaviour in mice'],
    ['Retracted-and-replaced articles in the literature'],
    ['REMOVED-tumour margins'],
  ] as const)('a title that looks withdrawn but is not (%s)', ([title]) =>
    Effect.gen(function* () {
      const work = new Crossref.Work({ ...stubWork, title: [title] })

      const actual = yield* _.workToPreprint(work)

      expect(actual._tag).toStrictEqual('Preprint')
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )

  it.effect('no title', () =>
    Effect.gen(function* () {
      const work = new Crossref.Work({
        ...stubWork,
        title: [],
      })

      const actual = yield* Effect.flip(_.workToPreprint(work))

      expect(actual._tag).toStrictEqual('PreprintIsUnavailable')
      expect(actual.cause).toStrictEqual({ title: [] })
    }).pipe(Effect.provide(LanguageDetection.layerCld)),
  )
})

const stubWork = new Crossref.Work({
  DOI: Doi('10.2139/ssrn.5186959'),
  resource: {
    primary: {
      URL: new URL('https://www.ssrn.com/abstract=5186959'),
    },
  },
  title: [
    'Enhanced Flavoprotein Autofluorescence Imaging in Rats Using a Combination of Thin Skull Window and Skull-Clearing Reagents',
  ],
  author: [
    { given: 'Kazuaki', family: 'Nagasaka' },
    { given: 'Yuto', family: 'Ogawa' },
    { given: 'Daisuke', family: 'Ishii' },
    { given: 'Ayane', family: 'Nagao' },
    { given: 'Hitomi', family: 'Ikarashi' },
    { given: 'Naofumi', family: 'Otsuru' },
    { given: 'Hideaki', family: 'Onishi' },
  ],
  published: 2025,
  'group-title': 'SSRN',
  type: 'posted-content',
  subtype: 'preprint',
})
