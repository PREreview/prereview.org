import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/MarkRecordAsPublishedOnZenodo/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const recordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({ preprintReviewId, recordId: 67890 })

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-12-16T14:10:00Z'),
})

const recordPublished = new Events.ZenodoRecordForPreprintReviewWasPublished({ preprintReviewId })

const input = { preprintReviewId } satisfies _.Input

test.each<[string, ReadonlyArray<Events.Event>, ReturnType<typeof _.Command.decide>]>([
  ['not imported', [], Result.fail(new _.PreprintReviewHasNotBeenImported())],
  ['not published', [imported, recordCreated], Result.fail(new _.PreprintReviewHasNotBeenPublished())],
  ['no record', [imported, published], Result.fail(new _.PreprintReviewDoesNotHaveAZenodoRecord())],
  ['an unpublished record', [imported, recordCreated, published], Result.succeedSome(recordPublished)],
  ['a published record', [imported, recordCreated, published, recordPublished], Result.succeedNone],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
