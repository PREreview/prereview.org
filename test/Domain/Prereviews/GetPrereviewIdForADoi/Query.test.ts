import { Array, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewIdForADoi/Query.ts'
import { PrereviewIsNotFound } from '../../../../src/Domain/Prereviews/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const preprintReviewImported = new Events.PreprintReviewImported({
  authors: [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId.OrcidId('0000-0002-1825-0097') }],
  otherAuthors: 0,
  doi: Doi.Doi('10.5281/zenodo.1234'),
  id: 1234,
  license: 'CC-BY-4.0',
  published: Temporal.PlainDate.from('2026-11-01'),
  preprint: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') }),
  live: false,
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  language: 'en',
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  topics: [],
})

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const preprintReviewWasAssignedADoi = new Events.PreprintReviewWasAssignedADoi({
  preprintReviewId,
  doi: Doi.Doi('10.5281/zenodo.5678'),
})

const datasetReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const datasetReviewWasAssignedADoi = new Events.DatasetReviewWasAssignedADoi({
  datasetReviewId,
  doi: Doi.Doi('10.5281/zenodo.9012'),
})

const events = Array.make(preprintReviewImported, preprintReviewWasAssignedADoi, datasetReviewWasAssignedADoi)

describe('Query', () => {
  it.each<[string, Doi.Doi, Uuid.Uuid | number]>([
    ['an imported preprint review', Doi.Doi('10.5281/zenodo.1234'), 1234],
    ['a preprint review', Doi.Doi('10.5281/zenodo.5678'), preprintReviewId],
    ['a dataset review', Doi.Doi('10.5281/zenodo.9012'), datasetReviewId],
    ['a DOI in a different case', Doi.Doi('10.5281/ZENODO.9012'), datasetReviewId],
  ])('finds %s', (_case, doi, expected) => {
    const { initialState, updateStateWithEvents, query } = _.Query

    const actual = query(updateStateWithEvents(initialState, events), doi)

    expect(actual).toStrictEqual(Result.succeed(expected))
  })

  it('when the DOI is unknown', () => {
    const { initialState, updateStateWithEvents, query } = _.Query

    const actual = query(updateStateWithEvents(initialState, events), Doi.Doi('10.5281/zenodo.3456'))

    expect(actual).toStrictEqual(Result.fail(new PrereviewIsNotFound()))
  })
})
