import { Array, Data, Match, Option, Result, Schema } from 'effect'
import { OrcidId, Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
  putCode: Schema.Int,
  addedAt: Temporal.InstantSchema,
})

type State = Unknown | Known

class Unknown extends Data.TaggedClass('Unknown') {}

class Known extends Data.TaggedClass('Known') {}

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

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.some(events, Events.matches(createFilter(input))) ? new Known() : new Unknown()

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>> =>
  Match.valueTags(state, {
    Unknown: () => Result.succeed(Option.some(new Events.ReviewOnAnOrcidRecordWasImported(input))),
    Known: () => Result.succeed(Option.none()),
  })

export const Command = Commands.Command({
  name: 'Prereviewers.importReviewOnAnOrcidRecord',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
