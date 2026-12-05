import { Option } from 'effect'
import * as _ from '../../../src/ExternalInteractions/OpenAlexWorks/TextFromPreprint.ts'
import { rawHtml } from '../../../src/html.ts'
import * as fc from '../../fc.ts'
import { describe, expect, it } from '../../vitest.ts'

describe('TextFromPreprint', () => {
  it.prop('uses the title and abstract as plain text', [fc.languageCode(), fc.languageCode()], ([lang1, lang2]) => {
    const actual = _.TextFromPreprint({
      title: { language: lang1, text: rawHtml('The <i>title</i> of a preprint') },
      abstract: { language: lang2, text: rawHtml('<p>The <b>abstract</b> of a preprint.</p>') },
    })

    expect(actual).toStrictEqual(
      Option.some({ title: 'The title of a preprint', abstract: 'The abstract of a preprint.' }),
    )
  })

  it.prop('uses only the title when there is no abstract', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({ title: { language, text: rawHtml('The <i>title</i> of a preprint') } })

    expect(actual).toStrictEqual(Option.some({ title: 'The title of a preprint' }))
  })

  it.prop('uses only the title when the abstract is blank', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml('The title of a preprint') },
      abstract: { language, text: rawHtml('<p> </p>') },
    })

    expect(actual).toStrictEqual(Option.some({ title: 'The title of a preprint' }))
  })

  it.prop('trims whitespace', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml(' The title of a preprint\n') },
      abstract: { language, text: rawHtml('\n<p>The abstract of a preprint.</p>\n') },
    })

    expect(actual).toStrictEqual(
      Option.some({ title: 'The title of a preprint', abstract: 'The abstract of a preprint.' }),
    )
  })

  it.prop(
    'returns nothing when the text is shorter than 20 characters',
    [fc.languageCode(), fc.integer({ min: 0, max: 19 }), fc.integer({ min: 0, max: 19 })],
    ([language, titleLength, abstractLength]) => {
      const actual = _.TextFromPreprint({
        title: { language, text: rawHtml('t'.repeat(titleLength)) },
        abstract: { language, text: rawHtml('a'.repeat(Math.min(abstractLength, 19 - titleLength))) },
      })

      expect(actual).toStrictEqual(Option.none())
    },
  )

  it.prop('keeps text of exactly 20 characters', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml('t'.repeat(10)) },
      abstract: { language, text: rawHtml('a'.repeat(10)) },
    })

    expect(actual).toStrictEqual(Option.some({ title: 't'.repeat(10), abstract: 'a'.repeat(10) }))
  })

  it.prop('shortens the abstract to fit 2,000 characters', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml('t'.repeat(100)) },
      abstract: { language, text: rawHtml('a'.repeat(2000)) },
    })

    expect(actual).toStrictEqual(Option.some({ title: 't'.repeat(100), abstract: 'a'.repeat(1900) }))
  })

  it.prop('shortens the title to 2,000 characters and drops the abstract', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml('t'.repeat(2001)) },
      abstract: { language, text: rawHtml('a'.repeat(100)) },
    })

    expect(actual).toStrictEqual(Option.some({ title: 't'.repeat(2000) }))
  })

  it.prop('counts characters, not UTF-16 code units', [fc.languageCode()], ([language]) => {
    const actual = _.TextFromPreprint({
      title: { language, text: rawHtml('🧬'.repeat(1000)) },
      abstract: { language, text: rawHtml('🧪'.repeat(1001)) },
    })

    expect(actual).toStrictEqual(Option.some({ title: '🧬'.repeat(1000), abstract: '🧪'.repeat(1000) }))
  })
})
