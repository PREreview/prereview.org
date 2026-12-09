import { type Option, Result } from 'effect'
import * as Events from '../../../src/Domain/Events/Events.ts'
import * as _ from '../../../src/Domain/PreprintReviews/ImportPreprintReviewWithdrawal.ts'
import { Temporal } from '../../../src/types/index.ts'
import { expect, test } from '../../vitest.ts'

const input = {
  preprintReviewId: 17979584,
  withdrawnAt: Temporal.Instant.from('2025-12-19T09:26:55.769725Z'),
  reason: { _tag: 'Duplicate', of: 17979646 },
} satisfies _.Input

const imported = new Events.PreprintReviewWithdrawalImported(input)

const importedForAnotherReview = new Events.PreprintReviewWithdrawalImported({ ...input, preprintReviewId: 21242482 })

const importedWithADifferentDate = new Events.PreprintReviewWithdrawalImported({
  ...input,
  withdrawnAt: Temporal.Instant.from('2025-12-20T09:26:55.769725Z'),
})

const importedWithoutADate = new Events.PreprintReviewWithdrawalImported({
  ...input,
  withdrawnAt: 'not available from import source',
})

const importedWithADifferentReason = new Events.PreprintReviewWithdrawalImported({
  ...input,
  reason: { _tag: 'CodeOfConductViolation' },
})

const importedAsADuplicateOfAnotherReview = new Events.PreprintReviewWithdrawalImported({
  ...input,
  reason: { _tag: 'Duplicate', of: 17979645 },
})

test.each<[string, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['not imported', [], Result.succeedSome(imported)],
  ['imported for another review', [importedForAnotherReview], Result.succeedSome(imported)],
  ['already imported', [imported], Result.succeedNone],
  [
    'already imported with a different date',
    [importedWithADifferentDate],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'withdrawnAt' })),
  ],
  [
    'already imported without a date',
    [importedWithoutADate],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'withdrawnAt' })),
  ],
  [
    'already imported with a different reason',
    [importedWithADifferentReason],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'reason' })),
  ],
  [
    'already imported as a duplicate of another review',
    [importedAsADuplicateOfAnotherReview],
    Result.fail(new _.UnexpectedPreviousImport({ difference: 'reason' })),
  ],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.ImportPreprintReviewWithdrawal

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
