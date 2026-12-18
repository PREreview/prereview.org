import { HashSet, Option, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/GetOrcidRecordConnection/Query.ts'
import { NonEmptyString, OrcidId } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')

const scopes = HashSet.make(
  NonEmptyString.NonEmptyString('/activities/update'),
  NonEmptyString.NonEmptyString('/read-limited'),
)

const token = (value: string) => Option.some(NonEmptyString.NonEmptyString(value))

const imported = new Events.OrcidRecordConnectionImported({ orcidId, scopes, accessToken: token('imported') })

const connected = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId,
  connectedAt: now.subtract({ hours: 4 }),
  scopes,
  accessToken: token('connected'),
})

const reconnected = new Events.PrereviewerReconnectedTheirOrcidRecord({
  orcidId,
  reconnectedAt: now.subtract({ hours: 3 }),
  scopes: HashSet.make(NonEmptyString.NonEmptyString('/read-limited')),
  accessToken: token('reconnected'),
})

const disconnected = new Events.PrereviewerDisconnectedTheirOrcidRecord({
  orcidId,
  disconnectedAt: now.subtract({ hours: 2 }),
})

const connectedToADifferentRecord = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  connectedAt: now.subtract({ hours: 4 }),
  scopes,
  accessToken: token('different'),
})

describe('Query', () => {
  it.each<[string, ReadonlyArray<Events.Event>]>([
    ['no events', []],
    ['a different record connected', [connectedToADifferentRecord]],
  ])('when it has never been connected (%s)', (_case, events) => {
    const actual = _.Query.query(events, orcidId)

    expect(actual).toStrictEqual(Result.fail(new _.OrcidRecordHasNeverBeenConnected()))
  })

  it.each<
    [
      string,
      ReadonlyArray<Events.Event>,
      (
        | Events.OrcidRecordConnectionImported
        | Events.PrereviewerConnectedTheirOrcidRecord
        | Events.PrereviewerReconnectedTheirOrcidRecord
      ),
    ]
  >([
    ['connected', [connected], connected],
    ['imported', [imported], imported],
    ['reconnected', [connected, reconnected], reconnected],
    ['connected again', [connected, disconnected, reconnected], reconnected],
  ])('when it is connected (%s)', (_case, events, latest) => {
    const actual = _.Query.query(events, orcidId)

    expect(actual).toStrictEqual(
      Result.succeed(new _.Connected({ scopes: latest.scopes, accessToken: latest.accessToken })),
    )
  })

  it.each<[string, ReadonlyArray<Events.Event>, _.AccessToken]>([
    ['connected', [connected, disconnected], connected.accessToken],
    ['imported', [imported, disconnected], imported.accessToken],
    ['reconnected', [connected, reconnected, disconnected], reconnected.accessToken],
  ])('when it has been disconnected, it keeps the latest token (%s)', (_case, events, accessToken) => {
    const actual = _.Query.query(events, orcidId)

    expect(actual).toStrictEqual(Result.succeed(new _.Disconnected({ accessToken })))
  })
})
