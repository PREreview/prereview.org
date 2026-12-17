import { HashSet, Option, Redacted, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/ConnectOrcidRecord/Command.ts'
import { NonEmptyString, OrcidId } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')

const input = {
  orcidId,
  connectedAt: now,
  scopes: HashSet.make(
    NonEmptyString.NonEmptyString('/activities/update'),
    NonEmptyString.NonEmptyString('/read-limited'),
  ),
  accessToken: Redacted.make(NonEmptyString.NonEmptyString('new-access-token')),
} satisfies _.Input

const connected = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId,
  connectedAt: now.subtract({ hours: 3 }),
  scopes: HashSet.make(NonEmptyString.NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString.NonEmptyString('access-token')),
})

const reconnected = new Events.PrereviewerReconnectedTheirOrcidRecord({
  orcidId,
  reconnectedAt: now.subtract({ hours: 2 }),
  scopes: HashSet.make(NonEmptyString.NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString.NonEmptyString('another-access-token')),
})

const imported = new Events.OrcidRecordConnectionImported({
  orcidId,
  scopes: HashSet.make(NonEmptyString.NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString.NonEmptyString('imported-access-token')),
})

const disconnected = new Events.PrereviewerDisconnectedTheirOrcidRecord({
  orcidId,
  disconnectedAt: now.subtract({ hours: 1 }),
})

const connectedDifferentPrereviewer = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  connectedAt: now.subtract({ hours: 2 }),
  scopes: input.scopes,
  accessToken: Option.some(NonEmptyString.NonEmptyString('different-access-token')),
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['disconnected', [connected, disconnected]],
  ['disconnected after reconnecting', [connected, reconnected, disconnected]],
  ['disconnected after being imported', [imported, disconnected]],
  ['a different PREreviewer connected', [connectedDifferentPrereviewer]],
])('not connected (%s)', (_case, events) => {
  it('connects the ORCID record', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.PrereviewerConnectedTheirOrcidRecord({
            orcidId: input.orcidId,
            connectedAt: input.connectedAt,
            scopes: input.scopes,
            accessToken: Option.some(Redacted.value(input.accessToken)),
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['connected', [connected]],
  ['reconnected', [connected, reconnected]],
  ['imported', [imported]],
  ['reconnected after being imported', [imported, reconnected]],
  ['connected again', [connected, disconnected, connected]],
])('already connected (%s)', (_case, events) => {
  it('reconnects the ORCID record', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.PrereviewerReconnectedTheirOrcidRecord({
            orcidId: input.orcidId,
            reconnectedAt: input.connectedAt,
            scopes: input.scopes,
            accessToken: Option.some(Redacted.value(input.accessToken)),
          }),
        ),
      ),
    )
  })
})
