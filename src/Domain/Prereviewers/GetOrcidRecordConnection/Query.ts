import { Array, Data, type HashSet, Option, Result, type Types } from 'effect'
import { type NonEmptyString, OrcidId } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = OrcidId.OrcidIdSchema

export type AccessToken = Events.PrereviewerConnectedTheirOrcidRecord['accessToken']

export type OrcidRecordConnection = Connected | Disconnected

export class Connected extends Data.TaggedClass('Connected')<{
  scopes: HashSet.HashSet<NonEmptyString.NonEmptyString>
  accessToken: AccessToken
}> {}

export class Disconnected extends Data.TaggedClass('Disconnected')<{ accessToken: AccessToken }> {}

export class OrcidRecordHasNeverBeenConnected extends Data.TaggedError('OrcidRecordHasNeverBeenConnected') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'OrcidRecordConnectionImported',
      'PrereviewerConnectedTheirOrcidRecord',
      'PrereviewerReconnectedTheirOrcidRecord',
      'PrereviewerDisconnectedTheirOrcidRecord',
    ],
    predicates: { orcidId: input },
  })

const query = (
  events: ReadonlyArray<Events.Event>,
  input: Input,
): Result.Result<OrcidRecordConnection, OrcidRecordHasNeverBeenConnected> =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const latestConnection = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag(
          'OrcidRecordConnectionImported',
          'PrereviewerConnectedTheirOrcidRecord',
          'PrereviewerReconnectedTheirOrcidRecord',
        ),
      ),
      () => new OrcidRecordHasNeverBeenConnected(),
    )

    const isDisconnected = Option.exists(Array.last(filteredEvents), hasTag('PrereviewerDisconnectedTheirOrcidRecord'))

    if (isDisconnected) {
      return new Disconnected({ accessToken: latestConnection.accessToken })
    }

    return new Connected({ scopes: latestConnection.scopes, accessToken: latestConnection.accessToken })
  })

export const Query = Queries.OnDemandQuery({
  name: 'Prereviewers.getOrcidRecordConnection.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
