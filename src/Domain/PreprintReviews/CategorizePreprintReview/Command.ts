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

export class PreprintReviewHasAlreadyBeenCategorized extends Data.TaggedError(
  'PreprintReviewHasAlreadyBeenCategorized',
) {}

export type Error = PreprintReviewHasAlreadyBeenCategorized

type State = NotCategorized | HasBeenCategorized

class NotCategorized extends Data.TaggedClass('NotCategorized') {}

class HasBeenCategorized extends Data.TaggedClass('HasBeenCategorized')<{
  language: LanguageCode
  topics: ReadonlyArray<TopicId>
}> {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({ types: ['PreprintReviewWasCategorized'], predicates: { preprintReviewId } })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.reduce(
    Array.filter(events, Events.matches(createFilter(input))),
    new NotCategorized() as State,
    (state, { language, topics }) =>
      state._tag === 'NotCategorized' ? new HasBeenCategorized({ language, topics }) : state,
  )

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotCategorized: () => Result.succeedSome(new Events.PreprintReviewWasCategorized(input)),
    HasBeenCategorized: ({ language, topics }) =>
      language === input.language && Equal.equals(topics, input.topics)
        ? Result.succeedNone
        : Result.fail(new PreprintReviewHasAlreadyBeenCategorized()),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.categorizePreprintReview',
  createFilter,
  foldState,
  decide,
})
