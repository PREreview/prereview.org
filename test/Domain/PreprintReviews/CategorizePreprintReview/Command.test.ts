import { Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/PreprintReviews/CategorizePreprintReview/Command.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  language: 'en',
  topics: ['11251', '12030'],
} satisfies _.Input

const categorized = new Events.PreprintReviewWasCategorized(input)

const otherReviewCategorized = new Events.PreprintReviewWasCategorized({
  ...input,
  preprintReviewId: Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59'),
  language: 'pt',
})

test.each<[string, ReadonlyArray<Events.Event>, _.Input, ReturnType<typeof _.Command.decide>]>([
  ['not categorized', [], input, Result.succeedSome(categorized)],
  ['another review categorized', [otherReviewCategorized], input, Result.succeedSome(categorized)],
  ['already categorized the same way', [categorized], input, Result.succeedNone],
  [
    'already categorized with another language',
    [categorized],
    { ...input, language: 'pt' },
    Result.succeedSome(
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input.preprintReviewId, language: 'pt' }),
    ),
  ],
  [
    'already categorized with other topics',
    [categorized],
    { ...input, topics: ['11251'] },
    Result.succeedSome(
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input.preprintReviewId, topics: ['11251'] }),
    ),
  ],
  [
    'already categorized with another language and other topics',
    [categorized],
    { ...input, language: 'pt', topics: ['11251'] },
    Result.succeedSome(
      new Events.PreprintReviewWasRecategorized({
        preprintReviewId: input.preprintReviewId,
        language: 'pt',
        topics: ['11251'],
      }),
    ),
  ],
  [
    'already recategorized the same way',
    [
      categorized,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input.preprintReviewId, language: 'pt' }),
    ],
    { ...input, language: 'pt' },
    Result.succeedNone,
  ],
  [
    'recategorized back',
    [
      categorized,
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input.preprintReviewId, language: 'pt' }),
    ],
    input,
    Result.succeedSome(
      new Events.PreprintReviewWasRecategorized({ preprintReviewId: input.preprintReviewId, language: 'en' }),
    ),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
