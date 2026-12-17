import { Array, Data, Equal, Match, type Option, Result } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { TopicId } from '../../../types/Topic.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
  readonly language: LanguageCode
  readonly topics: ReadonlyArray<TopicId>
}

type State = NotCategorized | HasBeenCategorized

class NotCategorized extends Data.TaggedClass('NotCategorized') {}

class HasBeenCategorized extends Data.TaggedClass('HasBeenCategorized')<{
  language: LanguageCode
  topics: ReadonlyArray<TopicId>
}> {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: ['PreprintReviewWasCategorized', 'PreprintReviewWasRecategorized'],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.reduce(
    Array.filter(events, Events.matches(createFilter(input))),
    new NotCategorized() as State,
    (state, event) =>
      Match.valueTags(event, {
        PreprintReviewWasCategorized: ({ language, topics }) =>
          state._tag === 'NotCategorized' ? new HasBeenCategorized({ language, topics }) : state,
        PreprintReviewWasRecategorized: ({ language, topics }) =>
          state._tag === 'HasBeenCategorized'
            ? new HasBeenCategorized({ language: language ?? state.language, topics: topics ?? state.topics })
            : state,
      }),
  )

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>> =>
  Match.valueTags(state, {
    NotCategorized: () => Result.succeedSome(new Events.PreprintReviewWasCategorized(input)),
    HasBeenCategorized: state =>
      state.language === input.language && Equal.equals(state.topics, input.topics)
        ? Result.succeedNone
        : Result.succeedSome(
            new Events.PreprintReviewWasRecategorized({
              preprintReviewId: input.preprintReviewId,
              language: state.language === input.language ? undefined : input.language,
              topics: Equal.equals(state.topics, input.topics) ? undefined : input.topics,
            }),
          ),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.categorizePreprintReview',
  createFilter,
  foldState,
  decide,
})
