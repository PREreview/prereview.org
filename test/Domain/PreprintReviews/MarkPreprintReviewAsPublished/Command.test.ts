import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/MarkPreprintReviewAsPublished/Command.ts'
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

const categorized = new Events.PreprintReviewWasCategorized({ preprintReviewId, language: 'en', topics: [] })

const requested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId,
  requestedAt: Temporal.Instant.from('2026-12-16T14:00:00Z'),
})

const recordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({ preprintReviewId, recordId: 67890 })

const doiAssigned = new Events.PreprintReviewWasAssignedADoi({ preprintReviewId, doi: Doi.Doi('10.5281/zenodo.67890') })

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-12-16T14:10:00Z'),
})

const input = { preprintReviewId, publicationDate: published.publicationDate } satisfies _.Input

const ready = [imported, categorized, requested, recordCreated, doiAssigned]

test.each<[string, ReadonlyArray<Events.Event>, ReturnType<typeof _.Command.decide>]>([
  ['not imported', [], Result.fail(new _.PreprintReviewHasNotBeenImported())],
  [
    'not requested',
    [imported, categorized, doiAssigned],
    Result.fail(new _.PublicationOfPreprintReviewWasNotRequested()),
  ],
  [
    'not categorized',
    [imported, requested, doiAssigned],
    Result.fail(new _.PreprintReviewNotReadyToBeMarkedAsPublished({ missing: ['PreprintReviewWasCategorized'] })),
  ],
  [
    'no DOI',
    [imported, categorized, requested],
    Result.fail(new _.PreprintReviewNotReadyToBeMarkedAsPublished({ missing: ['PreprintReviewWasAssignedADoi'] })),
  ],
  [
    'neither categorized nor a DOI',
    [imported, requested],
    Result.fail(
      new _.PreprintReviewNotReadyToBeMarkedAsPublished({
        missing: ['PreprintReviewWasCategorized', 'PreprintReviewWasAssignedADoi'],
      }),
    ),
  ],
  ['ready', ready, Result.succeedSome(published)],
  ['already published', [...ready, published], Result.succeedNone],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
