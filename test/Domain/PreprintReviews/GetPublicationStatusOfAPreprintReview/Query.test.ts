import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetPublicationStatusOfAPreprintReview/Query.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5') satisfies _.Input

const otherPreprintReviewId = Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const imported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId: input,
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const requested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId: input,
  requestedAt: Temporal.Instant.from('2026-12-17T10:00:00Z'),
})

const published = new Events.PreprintReviewWasPublished({
  preprintReviewId: input,
  publicationDate: Temporal.Instant.from('2026-12-17T10:01:00Z'),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new _.UnknownPreprintReview())],
  [
    'another review',
    [new Events.UnpublishedPreprintReviewImported({ ...imported, preprintReviewId: otherPreprintReviewId })],
    Result.fail(new _.UnknownPreprintReview()),
  ],
  ['imported', [imported], Result.succeed({ authorId: imported.authorId, status: { _tag: 'NotRequested' } })],
  [
    'requested',
    [imported, requested],
    Result.succeed({
      authorId: imported.authorId,
      status: { _tag: 'BeingPublished', requestedAt: requested.requestedAt },
    }),
  ],
  [
    'published',
    [imported, requested, published],
    Result.succeed({ authorId: imported.authorId, status: { _tag: 'Published' } }),
  ],
  [
    'requested for another review',
    [
      imported,
      new Events.PublicationOfPreprintReviewWasRequested({ ...requested, preprintReviewId: otherPreprintReviewId }),
    ],
    Result.succeed({ authorId: imported.authorId, status: { _tag: 'NotRequested' } }),
  ],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
