import { Option, Result } from 'effect'
import * as Events from '../../../src/Domain/Events/Events.ts'
import * as PreprintReviews from '../../../src/Domain/PreprintReviews/index.ts'
import * as _ from '../../../src/Domain/PreprintReviews/WithdrawPreprintReview.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../src/Domain/Preprints/index.ts'
import { html } from '../../../src/html.ts'
import { Doi } from '../../../src/types/Doi.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { expect, test } from '../../vitest.ts'

const input = {
  preprintReviewId: 12345,
  withdrawnAt: Temporal.Instant.from('2026-12-03T12:00:00Z'),
  reason: 'requested-by-author',
} satisfies _.Input

const imported = new Events.PreprintReviewImported({
  authors: [{ _tag: 'PseudonymPersona', orcidId: OrcidId('0000-0002-1825-0097') }],
  otherAuthors: 0,
  doi: Doi('10.5281/zenodo.12345'),
  id: input.preprintReviewId,
  license: 'CC-BY-4.0',
  published: Temporal.Instant.from('2026-11-10T12:00:00Z'),
  preprint: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  live: false,
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  language: 'en',
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  topics: [],
})

const importedOtherReview = new Events.PreprintReviewImported({ ...imported, id: 67890 })

const withdrawn = new Events.PreprintReviewWasWithdrawn(input)

const withdrawnAtADifferentTime = new Events.PreprintReviewWasWithdrawn({
  ...input,
  withdrawnAt: Temporal.Instant.from('2026-12-02T12:00:00Z'),
})

const withdrawnOtherReview = new Events.PreprintReviewWasWithdrawn({ ...input, preprintReviewId: 67890 })

const withdrawalImported = new Events.PreprintReviewWithdrawalImported({
  preprintReviewId: input.preprintReviewId,
  withdrawnAt: Temporal.Instant.from('2026-11-20T11:57:05.19791Z'),
  reason: { _tag: 'RequestedByAuthor' },
})

test.each<[string, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], Result.fail(new PreprintReviews.PreprintReviewNotFound({}))],
  ['a different review', [importedOtherReview], Result.fail(new PreprintReviews.PreprintReviewNotFound({}))],
  ['published', [imported], Result.succeed(Option.some(new Events.PreprintReviewWasWithdrawn(input)))],
  [
    'a different review was withdrawn',
    [imported, importedOtherReview, withdrawnOtherReview],
    Result.succeed(Option.some(new Events.PreprintReviewWasWithdrawn(input))),
  ],
  ['already withdrawn', [imported, withdrawn], Result.succeed(Option.none())],
  ['already withdrawn at a different time', [imported, withdrawnAtADifferentTime], Result.succeed(Option.none())],
  ['withdrawal already imported', [imported, withdrawalImported], Result.succeed(Option.none())],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.WithdrawPreprintReview

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
