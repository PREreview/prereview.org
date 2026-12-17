import { Array, Data, HashSet, Match, Option, Redacted, Result, Schema } from 'effect'
import { NonEmptyString, OrcidId } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  scopes: Schema.HashSet(NonEmptyString.NonEmptyStringSchema),
  accessToken: Schema.Redacted(NonEmptyString.NonEmptyStringSchema, { disallowJsonEncode: true }),
})

export type Error = OrcidRecordConnectionIsMissingScopes

export class OrcidRecordConnectionIsMissingScopes extends Data.TaggedError('OrcidRecordConnectionIsMissingScopes') {}

type State = Unknown | Known

class Unknown extends Data.TaggedClass('Unknown') {}

class Known extends Data.TaggedClass('Known') {}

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

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.some(events, Events.matches(createFilter(input))) ? new Known() : new Unknown()

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    Unknown: () =>
      !HashSet.has(input.scopes, NonEmptyString.NonEmptyString('/activities/update'))
        ? Result.fail(new OrcidRecordConnectionIsMissingScopes())
        : Result.succeed(
            Option.some(
              new Events.OrcidRecordConnectionImported({
                orcidId: input.orcidId,
                scopes: input.scopes,
                accessToken: Option.some(Redacted.value(input.accessToken)),
              }),
            ),
          ),
    Known: () => Result.succeed(Option.none()),
  })

export const Command = Commands.Command({
  name: 'Prereviewers.importOrcidRecordConnection',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
