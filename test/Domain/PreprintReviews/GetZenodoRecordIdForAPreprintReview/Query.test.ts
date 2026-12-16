import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Errors from '../../../../src/Domain/PreprintReviews/Errors.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/GetZenodoRecordIdForAPreprintReview/Query.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const input = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5') satisfies _.Input

const otherReviewId = Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const recordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({ preprintReviewId: input, recordId: 67890 })

const otherReviewRecordCreated = new Events.ZenodoRecordForPreprintReviewWasCreated({
  preprintReviewId: otherReviewId,
  recordId: 12345,
})

const importedInput = 12345 satisfies _.Input

const reviewImported = new Events.PreprintReviewImported({
  authors: [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId('0000-0002-1825-0097') }],
  otherAuthors: 0,
  doi: Doi('10.5281/zenodo.12345'),
  id: importedInput,
  license: 'CC-BY-4.0',
  published: Temporal.Instant.from('2026-11-10T14:25:00Z'),
  preprint: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  live: false,
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  language: 'en',
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  topics: [],
})

const otherReviewImported = new Events.PreprintReviewImported({ ...reviewImported, id: 67890 })

test.each<[string, _.Input, ReadonlyArray<Events.Event>, Result.Result<_.Result, _.Error>]>([
  ['no events', input, [], Result.fail(new Errors.PreprintReviewNotFound({}))],
  ['record created', input, [recordCreated], Result.succeed(67890)],
  [
    'record created for another review',
    input,
    [otherReviewRecordCreated],
    Result.fail(new Errors.PreprintReviewNotFound({})),
  ],
  ['records created for several reviews', input, [otherReviewRecordCreated, recordCreated], Result.succeed(67890)],
  ['imported review: no events', importedInput, [], Result.fail(new Errors.PreprintReviewNotFound({}))],
  ['imported review', importedInput, [reviewImported], Result.succeed(12345)],
  ['another review imported', importedInput, [otherReviewImported], Result.fail(new Errors.PreprintReviewNotFound({}))],
])('%s', (_name, input, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
