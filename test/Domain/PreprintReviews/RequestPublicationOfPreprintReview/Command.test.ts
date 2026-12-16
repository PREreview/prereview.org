import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/RequestPublicationOfPreprintReview/Command.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const input = {
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  requestedAt: Temporal.Instant.from('2026-12-16T14:20:00Z'),
} satisfies _.Input

const otherReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input.preprintReviewId,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  otherAuthors: [],
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const requested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId: input.preprintReviewId,
  requestedAt: Temporal.Instant.from('2026-12-16T14:00:00Z'),
})

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId: input.preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-12-16T14:10:00Z'),
})

const otherReviewImported = new Events.UnpublishedPreprintReviewImported({
  ...imported,
  preprintReviewId: otherReviewId,
})

const otherReviewRequested = new Events.PublicationOfPreprintReviewWasRequested({
  ...requested,
  preprintReviewId: otherReviewId,
})

const otherReviewPublished = new Events.PreprintReviewWasPublished({ ...published, preprintReviewId: otherReviewId })

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['another review imported', [otherReviewImported]],
])('has not been imported (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.PreprintReviewHasNotBeenImported()))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['imported', [imported]],
  [
    'another review requested and published',
    [imported, otherReviewImported, otherReviewRequested, otherReviewPublished],
  ],
])('is ready to be published (%s)', (_case, events) => {
  it('requests publication', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeedSome(
        new Events.PublicationOfPreprintReviewWasRequested({
          preprintReviewId: input.preprintReviewId,
          requestedAt: input.requestedAt,
        }),
      ),
    )
  })
})

describe('is being published', () => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.Command

    const state = foldState([imported, requested], input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.PreprintReviewIsBeingPublished()))
  })
})

describe('has been published', () => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.Command

    const state = foldState([imported, requested, published], input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new _.PreprintReviewHasBeenPublished()))
  })
})
