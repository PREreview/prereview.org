import { Array, Data, Match, Option, Result, Schema } from 'effect'
import { OrcidId, Temporal } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  disconnectedAt: Temporal.InstantSchema,
})

type State = NotConnected | Connected

class NotConnected extends Data.TaggedClass('NotConnected') {}

class Connected extends Data.TaggedClass('Connected') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'OrcidRecordConnectionImported',
      'PrereviewerConnectedTheirOrcidRecord',
      'PrereviewerReconnectedTheirOrcidRecord',
      'PrereviewerDisconnectedTheirOrcidRecord',
    ],
    predicates: { orcidId: input.orcidId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const lastEvent = Array.findLast(events, Events.matches(createFilter(input)))

  return Option.match(lastEvent, {
    onNone: () => new NotConnected(),
    onSome: Match.valueTags({
      OrcidRecordConnectionImported: () => new Connected(),
      PrereviewerConnectedTheirOrcidRecord: () => new Connected(),
      PrereviewerReconnectedTheirOrcidRecord: () => new Connected(),
      PrereviewerDisconnectedTheirOrcidRecord: () => new NotConnected(),
    }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>> =>
  Match.valueTags(state, {
    NotConnected: () => Result.succeed(Option.none()),
    Connected: () => Result.succeed(Option.some(new Events.PrereviewerDisconnectedTheirOrcidRecord(input))),
  })

export const Command = Commands.Command({
  name: 'Prereviewers.disconnectOrcidRecord',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
