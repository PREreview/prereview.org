import * as Datasets from '../../src/Domain/Datasets/index.ts'
import * as Preprints from '../../src/Domain/Preprints/index.ts'
import { PreprintTitle } from '../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../src/Domain/ReviewRequests/index.ts'
import { rawHtml } from '../../src/html.ts'
import { DefaultLocale } from '../../src/locales/index.ts'
import { Doi, Temporal } from '../../src/types/index.ts'
import * as _ from '../../src/WebApp/MyReviewRequestsPage/ListOfReviewRequestsPage.ts'
import { expect, test } from '../base.ts'

test('content looks right with one request', async ({ showPage }) => {
  const response = _.ListOfReviewRequestsPage({ locale, reviewRequests: [reviewRequest1] })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

test('content looks right with multiple requests', async ({ showPage }) => {
  const response = _.ListOfReviewRequestsPage({
    locale,
    reviewRequests: [reviewRequest1, reviewRequest2, reviewRequest3, reviewRequest4, reviewRequest5],
  })

  const content = await showPage(response)

  await expect(content).toHaveScreenshot()
})

const locale = DefaultLocale

const reviewRequest1 = new ReviewRequests.PreprintReviewRequestForPrereviewer({
  published: Temporal.PlainDate.from('2024-04-24'),
  subfields: ['3304'],
  preprint: PreprintTitle({
    id: new Preprints.ScieloPreprintId({ value: Doi.Doi('10.1590/scielopreprints.8406') }),
    language: 'pt',
    title: rawHtml('TENDÊNCIAS TEMÁTICAS DE PESQUISAS SOBRE FORMAÇÃO DE PROFESSORES: REVISÃO BIBLIOMÉTRICA'),
  }),
})

const reviewRequest2 = new ReviewRequests.PreprintReviewRequestForPrereviewer({
  published: Temporal.PlainDate.from('2024-04-24'),
  subfields: [],
  preprint: PreprintTitle({
    id: new Preprints.ScieloPreprintId({ value: Doi.Doi('10.1590/scielopreprints.8470') }),
    language: 'pt',
    title: rawHtml('CORPOS, SOCIEDADE E ESPAÇOS ACADÊMICOS: IDENTIDADES SUBALTERNAS E O DESAFIO DA CIDADANIA'),
  }),
})

const reviewRequest3 = new ReviewRequests.PreprintReviewRequestForPrereviewer({
  published: Temporal.PlainDate.from('2024-04-23'),
  subfields: ['2303', '1312'],
  preprint: PreprintTitle({
    id: new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/2024.04.20.590411') }),
    language: 'en',
    title: rawHtml('A Blueprint for Broadly Effective Bacteriophage Therapy Against Bacterial Infections'),
  }),
})

const reviewRequest4 = new ReviewRequests.PreprintReviewRequestForPrereviewer({
  published: Temporal.PlainDate.from('2024-04-23'),
  subfields: ['2307', '3600', '3308'],
  preprint: PreprintTitle({
    id: new Preprints.ScieloPreprintId({ value: Doi.Doi('10.1590/scielopreprints.8326') }),
    language: 'es',
    title: rawHtml('FACTORES ASOCIADOS A LA ERC-5 EN PACIENTES DE UNA EPS DEL VALLE DEL CAUCA 2018-2020'),
  }),
})

const reviewRequest5 = new ReviewRequests.DatasetReviewRequestForPrereviewer({
  published: Temporal.PlainDate.from('2024-04-22'),
  subfields: ['1105', '2309'],
  dataset: new Datasets.DatasetTitle({
    id: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
    language: 'en',
    title: rawHtml('Metadata collected from 500 articles in the field of ecology and evolution'),
  }),
})
