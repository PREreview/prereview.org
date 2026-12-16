import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/MarkDoiAsAssigned/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  doi: Doi.Doi('10.5281/zenodo.67890'),
} satisfies _.Input

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input.preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const assigned = new Events.PreprintReviewWasAssignedADoi(input)

const otherReviewAssigned = new Events.PreprintReviewWasAssignedADoi({
  preprintReviewId: Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59'),
  doi: Doi.Doi('10.5281/zenodo.12345'),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Input, ReturnType<typeof _.Command.decide>]>([
  ['not imported', [], input, Result.fail(new _.PreprintReviewHasNotBeenImported())],
  ['imported', [imported], input, Result.succeedSome(assigned)],
  ['imported, another review has a DOI', [imported, otherReviewAssigned], input, Result.succeedSome(assigned)],
  ['already has the DOI', [imported, assigned], input, Result.succeedNone],
  [
    'already has another DOI',
    [imported, assigned],
    { ...input, doi: Doi.Doi('10.5281/zenodo.99999') },
    Result.fail(new _.PreprintReviewAlreadyHasADoi()),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
