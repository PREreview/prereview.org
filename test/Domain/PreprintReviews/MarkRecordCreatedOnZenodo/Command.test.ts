import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/MarkRecordCreatedOnZenodo/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = { preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'), recordId: 67890 } satisfies _.Input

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

const recordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated(input)

const otherReviewRecordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({
  preprintReviewId: Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59'),
  recordId: 12345,
})

test.each<[string, ReadonlyArray<Events.Event>, ReturnType<typeof _.Command.decide>]>([
  ['not imported', [], Result.fail(new _.PreprintReviewHasNotBeenImported())],
  ['imported', [imported], Result.succeedSome(recordCreated)],
  ['imported, another review has a record', [imported, otherReviewRecordCreated], Result.succeedSome(recordCreated)],
  ['already has a record', [imported, recordCreated], Result.fail(new _.PreprintReviewAlreadyHasAZenodoRecord())],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
