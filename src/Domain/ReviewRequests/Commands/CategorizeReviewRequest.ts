import { Array, Boolean, Data, Equal, Match, Option, Result, Schema } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { TopicId } from '../../../types/Topic.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import type * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  language: Events.ReviewRequestWasCategorized.fields.language,
  topics: Events.ReviewRequestWasCategorized.fields.topics,
  reviewRequestId: Events.ReviewRequestWasCategorized.fields.reviewRequestId,
})

export type Error = Errors.ReviewRequestWasAlreadyCategorized

type State = NotCategorized | HasBeenCategorized

class NotCategorized extends Data.TaggedClass('NotCategorized') {}

class HasBeenCategorized extends Data.TaggedClass('HasBeenCategorized')<{
  language: LanguageCode
  topics: ReadonlyArray<TopicId>
}> {}

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: ['ReviewRequestWasCategorized', 'ReviewRequestWasRecategorized'],
    predicates: { reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  return Array.reduce(filteredEvents, new NotCategorized(), foldStateWithPertinentEvent)
}

const foldStateWithPertinentEvent = (
  state: State,
  event: Events.ReviewRequestWasCategorized | Events.ReviewRequestWasRecategorized,
): State =>
  Match.valueTags(event, {
    ReviewRequestWasCategorized: event =>
      Match.valueTags(state, {
        NotCategorized: () =>
          new HasBeenCategorized({
            language: event.language,
            topics: event.topics,
          }),
        HasBeenCategorized: state => state,
      }),
    ReviewRequestWasRecategorized: event =>
      Match.valueTags(state, {
        NotCategorized: state => state,
        HasBeenCategorized: state =>
          new HasBeenCategorized({
            language: event.language ?? state.language,
            topics: event.topics ?? state.topics,
          }),
      }),
  })

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    NotCategorized: () =>
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasCategorized({
            language: input.language,
            topics: input.topics,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
    HasBeenCategorized: state =>
      Boolean.match(
        Boolean.every([Equal.equals(input.language, state.language), Equal.equals(input.topics, state.topics)]),
        {
          onTrue: () => Result.succeed(Option.none()),
          onFalse: () => Result.succeed(Option.some(constructRecategorizationEvent(state, input))),
        },
      ),
  })

const constructRecategorizationEvent = (
  state: HasBeenCategorized,
  input: Input,
): Events.ReviewRequestWasRecategorized => {
  const language = Equal.equals(input.language, state.language) ? undefined : input.language
  const topics = Equal.equals(input.topics, state.topics) ? undefined : input.topics

  return new Events.ReviewRequestWasRecategorized({
    reviewRequestId: input.reviewRequestId,
    language,
    topics,
  })
}

export const CategorizeReviewRequest = Commands.Command({
  name: 'ReviewRequestCommands.categorizeReviewRequest',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
