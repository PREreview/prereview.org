import { Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/CategorizeReviewRequest.ts'
import { Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const reviewRequestWasAccepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: Temporal.Now.instant().subtract({ hours: 1 }),
  reviewRequestId,
})
const reviewRequestWasCategorized = new Events.ReviewRequestWasCategorized({
  language: 'es',
  topics: ['12520', '13393'],
  reviewRequestId,
})
const reviewRequestWasRecategorizedWithLanguage = new Events.ReviewRequestWasRecategorized({
  language: 'pt',
  reviewRequestId,
})
const reviewRequestWasRecategorizedWithTopics = new Events.ReviewRequestWasRecategorized({
  topics: ['10010'],
  reviewRequestId,
})
const otherReviewRequestWasCategorized = new Events.ReviewRequestWasCategorized({
  language: 'pt',
  topics: ['14113'],
  reviewRequestId: otherReviewRequestId,
})

const categorizedInput = { language: 'es', topics: ['12520', '13393'], reviewRequestId } satisfies _.Input

test.each<[string, ReadonlyArray<Events.Event>, _.Input, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  [
    'not categorized (no events)',
    [],
    categorizedInput,
    Result.succeed(Option.some(new Events.ReviewRequestWasCategorized(categorizedInput))),
  ],
  [
    'not categorized (other events)',
    [reviewRequestWasAccepted],
    categorizedInput,
    Result.succeed(Option.some(new Events.ReviewRequestWasCategorized(categorizedInput))),
  ],
  [
    'not categorized (another review request was)',
    [otherReviewRequestWasCategorized],
    categorizedInput,
    Result.succeed(Option.some(new Events.ReviewRequestWasCategorized(categorizedInput))),
  ],
  ['categorized with the same details', [reviewRequestWasCategorized], categorizedInput, Result.succeed(Option.none())],
  [
    'categorized with the same details (other events)',
    [reviewRequestWasAccepted, reviewRequestWasCategorized, otherReviewRequestWasCategorized],
    categorizedInput,
    Result.succeed(Option.none()),
  ],
  [
    'recategorized with a language, then the same details',
    [reviewRequestWasCategorized, reviewRequestWasRecategorizedWithLanguage],
    { ...categorizedInput, language: 'pt' },
    Result.succeed(Option.none()),
  ],
  [
    'recategorized with topics, then the same details',
    [reviewRequestWasCategorized, reviewRequestWasRecategorizedWithTopics],
    { ...categorizedInput, topics: ['10010'] },
    Result.succeed(Option.none()),
  ],
  [
    'categorized with a different language',
    [reviewRequestWasCategorized],
    { ...categorizedInput, language: 'de' },
    Result.succeed(Option.some(new Events.ReviewRequestWasRecategorized({ reviewRequestId, language: 'de' }))),
  ],
  [
    'categorized with different topics',
    [reviewRequestWasCategorized],
    { ...categorizedInput, topics: ['10202'] },
    Result.succeed(Option.some(new Events.ReviewRequestWasRecategorized({ reviewRequestId, topics: ['10202'] }))),
  ],
  [
    'categorized with all different details',
    [reviewRequestWasCategorized],
    { ...categorizedInput, language: 'de', topics: ['13152'] },
    Result.succeed(
      Option.some(new Events.ReviewRequestWasRecategorized({ reviewRequestId, language: 'de', topics: ['13152'] })),
    ),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.CategorizeReviewRequest

  const actual = decide(foldState(events, input), input)

  expect(actual).toStrictEqual(expected)
})
