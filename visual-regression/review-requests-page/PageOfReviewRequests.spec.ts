import * as Datasets from '../../src/Domain/Datasets/index.ts'
import { BiorxivPreprintId, PreprintTitle, ScieloPreprintId } from '../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../src/Domain/ReviewRequests/index.ts'
import { rawHtml } from '../../src/html.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { Doi } from '../../src/types/Doi.ts'
import * as _ from '../../src/WebApp/ReviewRequestsPage/PageOfReviewRequests.ts'
import { expect, test } from '../base.ts'

test('content looks right', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 1,
    totalPages: 3,
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with a language', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 1,
    totalPages: 3,
    language: 'es',
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with a field', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 1,
    totalPages: 3,
    field: '30',
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with a server', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 1,
    totalPages: 3,
    server: 'biorxiv-medrxiv',
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks on a middle page', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 2,
    totalPages: 3,
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks on the last page', async ({ showPage }) => {
  const response = _.PageOfReviewRequests({
    currentPage: 3,
    totalPages: 3,
    reviewRequests: [reviewRequest1],
    locale,
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const locale = DefaultLocale

const reviewRequest1 = new ReviewRequests.PublishedPreprintReviewRequest({
  published: Temporal.PlainDate.from('2024-04-24'),
  fields: ['33'],
  subfields: ['3304'],
  preprint: PreprintTitle({
    id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.8406') }),
    language: 'pt',
    title: rawHtml('TENDÊNCIAS TEMÁTICAS DE PESQUISAS SOBRE FORMAÇÃO DE PROFESSORES: REVISÃO BIBLIOMÉTRICA'),
  }),
})

const reviewRequest2 = new ReviewRequests.PublishedPreprintReviewRequest({
  published: Temporal.PlainDate.from('2024-04-24'),
  fields: [],
  subfields: [],
  preprint: PreprintTitle({
    id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.8470') }),
    language: 'pt',
    title: rawHtml('CORPOS, SOCIEDADE E ESPAÇOS ACADÊMICOS: IDENTIDADES SUBALTERNAS E O DESAFIO DA CIDADANIA'),
  }),
})

const reviewRequest3 = new ReviewRequests.PublishedPreprintReviewRequest({
  published: Temporal.PlainDate.from('2024-04-23'),
  fields: ['23', '13'],
  subfields: ['2303', '1312'],
  preprint: PreprintTitle({
    id: new BiorxivPreprintId({ value: Doi('10.1101/2024.04.20.590411') }),
    language: 'en',
    title: rawHtml('A Blueprint for Broadly Effective Bacteriophage Therapy Against Bacterial Infections'),
  }),
})

const reviewRequest4 = new ReviewRequests.PublishedPreprintReviewRequest({
  published: Temporal.PlainDate.from('2024-04-23'),
  fields: ['23', '36', '33'],
  subfields: ['2307', '3600', '3308'],
  preprint: PreprintTitle({
    id: new ScieloPreprintId({ value: Doi('10.1590/scielopreprints.8326') }),
    language: 'es',
    title: rawHtml('FACTORES ASOCIADOS A LA ERC-5 EN PACIENTES DE UNA EPS DEL VALLE DEL CAUCA 2018-2020'),
  }),
})

const reviewRequest5 = new ReviewRequests.PublishedDatasetReviewRequest({
  published: Temporal.PlainDate.from('2024-04-22'),
  fields: ['11', '23'],
  subfields: ['1105', '2309'],
  dataset: new Datasets.DatasetTitle({
    id: new Datasets.DryadDatasetId({ value: Doi('10.5061/dryad.wstqjq2n3') }),
    language: 'en',
    title: rawHtml('Metadata collected from 500 articles in the field of ecology and evolution'),
  }),
})
