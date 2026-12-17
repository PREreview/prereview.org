import { BiorxivPreprintId, PhilsciPreprintId, PreprintTitle } from '../../../src/Domain/Preprints/index.ts'
import { html } from '../../../src/html.ts'
import { DefaultLocale } from '../../../src/locales/index.ts'
import { Doi } from '../../../src/types/Doi.ts'
import * as _ from '../../../src/WebApp/ReviewAPreprintFlow/ReviewPublishedPage/ReviewPublishedPage.ts'
import { expect, test } from '../../base.ts'

const locale = DefaultLocale

test('content looks right', async ({ showPage }) => {
  const response = _.ReviewPublishedPage({
    ...review,
    preprint,
    url: new URL('http://example.com/review'),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when using a pseudonym', async ({ showPage }) => {
  const response = _.ReviewPublishedPage({
    ...review,
    persona: 'pseudonym',
    preprint,
    url: new URL('http://example.com/review'),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when the preprint is not on Sciety', async ({ showPage }) => {
  const response = _.ReviewPublishedPage({
    ...review,
    preprint: PreprintTitle({
      id: new PhilsciPreprintId({ value: 21986 }),
      title: html`Philosophy of Open Science`,
      language: 'en',
    }),
    url: new URL('http://example.com/review'),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right when there are more authors', async ({ showPage }) => {
  const response = _.ReviewPublishedPage({
    ...review,
    hasOtherAuthors: true,
    preprint,
    url: new URL('http://example.com/review'),
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const preprint = PreprintTitle({
  id: new BiorxivPreprintId({ value: Doi('10.1101/2022.01.13.476201') }),
  title: html`The role of LHCBM1 in non-photochemical quenching in <i>Chlamydomonas reinhardtii</i>`,
  language: 'en',
})

const review = {
  doi: Doi('10.5281/zenodo.10779310'),
  hasOtherAuthors: false,
  persona: 'public',
} as const
