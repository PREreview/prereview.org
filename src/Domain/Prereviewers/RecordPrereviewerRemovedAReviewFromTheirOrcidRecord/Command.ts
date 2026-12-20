import { Array, Data, Match, Option, Result, Schema } from 'effect'
import { OrcidId, Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
  noticedAt: Temporal.InstantSchema,
})

type State = NotOnTheRecord | OnTheRecord

class NotOnTheRecord extends Data.TaggedClass('NotOnTheRecord') {}

class OnTheRecord extends Data.TaggedClass('OnTheRecord') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewOnAnOrcidRecordWasImported',
      'ReviewWasAddedToAnOrcidRecord',
      'ReviewWasRemovedFromAnOrcidRecord',
      'PrereviewerRemovedAReviewFromTheirOrcidRecord',
    ],
    predicates: { orcidId: input.orcidId, reviewId: input.reviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const lastEvent = Array.findLast(events, Events.matches(createFilter(input)))

  return Option.match(lastEvent, {
    onNone: () => new NotOnTheRecord(),
    onSome: Match.valueTags({
      ReviewOnAnOrcidRecordWasImported: () => new OnTheRecord(),
      ReviewWasAddedToAnOrcidRecord: () => new OnTheRecord(),
      ReviewWasRemovedFromAnOrcidRecord: () => new NotOnTheRecord(),
      PrereviewerRemovedAReviewFromTheirOrcidRecord: () => new NotOnTheRecord(),
    }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>> =>
  Match.valueTags(state, {
    NotOnTheRecord: () => Result.succeed(Option.none()),
    OnTheRecord: () => Result.succeed(Option.some(new Events.PrereviewerRemovedAReviewFromTheirOrcidRecord(input))),
  })

export const Command = Commands.Command({
  name: 'Prereviewers.recordPrereviewerRemovedAReviewFromTheirOrcidRecord',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
