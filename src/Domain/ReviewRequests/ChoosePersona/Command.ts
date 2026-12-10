import { Array, Boolean, Data, Equal, Match, Option, Result, Schema, type Types } from 'effect'
import { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  persona: Schema.Literals(['public', 'pseudonym']),
  reviewRequestId: Uuid.UuidSchema,
})

export type Error = Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished

type State = NotStarted | NotChosen | HasBeenChosen | HasBeenPublished

class NotStarted extends Data.TaggedClass('NotStarted') {}

class NotChosen extends Data.TaggedClass('NotChosen') {}

class HasBeenChosen extends Data.TaggedClass('HasBeenChosen')<{
  persona: 'public' | 'pseudonym'
}> {}

class HasBeenPublished extends Data.TaggedClass('HasBeenPublished') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (
    !Array.some(filteredEvents, hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'))
  ) {
    return new NotStarted()
  }

  if (Array.some(filteredEvents, hasTag('ReviewRequestWasPublished'))) {
    return new HasBeenPublished()
  }

  return Option.match(
    Array.findLast(
      filteredEvents,
      (event: Events.Event): event is Events.PersonaForAReviewRequestWasChosen =>
        event._tag === 'PersonaForAReviewRequestWasChosen',
    ),
    {
      onNone: () => new NotChosen(),
      onSome: ({ persona }) => new HasBeenChosen({ persona }),
    },
  )
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.ReviewRequestEvent>, Error> =>
  Match.valueTags(state, {
    NotStarted: () => Result.fail(new Errors.UnknownReviewRequest({})),
    NotChosen: () =>
      Result.succeed(
        Option.some(
          new Events.PersonaForAReviewRequestWasChosen({
            persona: input.persona,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
    HasBeenChosen: ({ persona }) =>
      Boolean.match(Equal.equals(input.persona, persona), {
        onTrue: () => Result.succeed(Option.none()),
        onFalse: () =>
          Result.succeed(
            Option.some(
              new Events.PersonaForAReviewRequestWasChosen({
                persona: input.persona,
                reviewRequestId: input.reviewRequestId,
              }),
            ),
          ),
      }),
    HasBeenPublished: () => Result.fail(new Errors.ReviewRequestHasBeenPublished({})),
  })

export const Command = Commands.Command({
  name: 'ReviewRequests.choosePersona',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
