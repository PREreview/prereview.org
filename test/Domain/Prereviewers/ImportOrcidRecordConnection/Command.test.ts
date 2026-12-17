import { HashSet, Option, Redacted, Result } from 'effect'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/Prereviewers/ImportOrcidRecordConnection/Command.ts'
import { NonEmptyString, OrcidId } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const now = Temporal.Now.instant()

const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')

const input = {
  orcidId,
  scopes: HashSet.make(
    NonEmptyString.NonEmptyString('/activities/update'),
    NonEmptyString.NonEmptyString('/read-limited'),
  ),
  accessToken: Redacted.make(NonEmptyString.NonEmptyString('access-token')),
} satisfies _.Input

const connected = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId,
  connectedAt: now.subtract({ hours: 3 }),
  scopes: input.scopes,
  accessToken: Option.some(NonEmptyString.NonEmptyString('access-token')),
})

const reconnected = new Events.PrereviewerReconnectedTheirOrcidRecord({
  orcidId,
  reconnectedAt: now.subtract({ hours: 2 }),
  scopes: input.scopes,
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
  ['a different PREreviewer connected', [connectedDifferentPrereviewer]],
])('nothing known about the connection (%s)', (_case, events) => {
  it('imports the connection', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.OrcidRecordConnectionImported({
            orcidId: input.orcidId,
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
  ['disconnected', [connected, disconnected]],
  ['imported', [imported]],
  ['imported and disconnected', [imported, disconnected]],
])('something already known about the connection (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.Command

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})

describe.each<[string, HashSet.HashSet<NonEmptyString.NonEmptyString>]>([
  ['no scopes', HashSet.empty()],
  ['only reading', HashSet.make(NonEmptyString.NonEmptyString('/read-limited'))],
  ['only authenticating', HashSet.make(NonEmptyString.NonEmptyString('/authenticate'))],
])('the connection is missing the scope to add activities (%s)', (_case, scopes) => {
  it('rejects the import', () => {
    const { foldState, decide } = _.Command

    const state = foldState([], { ...input, scopes })

    const actual = decide(state, { ...input, scopes })

    expect(actual).toStrictEqual(Result.fail(new _.OrcidRecordConnectionIsMissingScopes()))
  })
})
