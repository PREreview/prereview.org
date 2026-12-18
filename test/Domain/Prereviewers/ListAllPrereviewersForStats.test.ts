import { Array, HashSet, Option, Result } from 'effect'
import * as Events from '../../../src/Domain/Events/Events.ts'
import * as _ from '../../../src/Domain/Prereviewers/ListAllPrereviewersForStats.ts'
import { OrcidId, Pseudonym } from '../../../src/types/index.ts'
import { NonEmptyString } from '../../../src/types/NonEmptyString.ts'
import { expect, test } from '../../vitest.ts'

const imported1 = new Events.RegisteredPrereviewerImported({
  orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
  pseudonym: Pseudonym.Pseudonym('Orange Panda'),
  registeredAt: Temporal.Now.instant().subtract({ hours: 1 }),
})

const registered2 = new Events.PrereviewerRegistered({
  orcidId: OrcidId.OrcidId('0000-0002-6109-0367'),
  pseudonym: Pseudonym.Pseudonym('Blue Panda'),
  registeredAt: Temporal.Now.instant(),
})

const imported3 = new Events.RegisteredPrereviewerImported({
  orcidId: OrcidId.OrcidId('0000-0003-4921-6155'),
  pseudonym: Pseudonym.Pseudonym('Green Panda'),
  registeredAt: 'not available from import source',
})

const imported1OptedInToReviewNotifications =
  new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
    orcidId: imported1.orcidId,
    optedInAt: Temporal.Now.instant().subtract({ hours: 1 }),
  })

const imported1OptedInAgainToReviewNotifications =
  new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
    ...imported1OptedInToReviewNotifications,
    optedInAt: Temporal.Now.instant().subtract({ minutes: 10 }),
  })

const imported1OptedOutOfReviewNotifications =
  new Events.PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests({
    orcidId: imported1.orcidId,
    optedOutAt: Temporal.Now.instant().subtract({ minutes: 30 }),
  })

const registered2OptedInToReviewNotifications =
  new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
    orcidId: registered2.orcidId,
    optedInAt: Temporal.Now.instant().subtract({ hours: 30 }),
  })

const imported1RecordConnectionImported = new Events.OrcidRecordConnectionImported({
  orcidId: imported1.orcidId,
  scopes: HashSet.make(NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString('imported-access-token')),
})

const imported1ConnectedOrcidRecord = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId: imported1.orcidId,
  connectedAt: Temporal.Now.instant().subtract({ hours: 3 }),
  scopes: HashSet.make(NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString('access-token')),
})

const imported1ReconnectedOrcidRecord = new Events.PrereviewerReconnectedTheirOrcidRecord({
  orcidId: imported1.orcidId,
  reconnectedAt: Temporal.Now.instant().subtract({ hours: 2 }),
  scopes: HashSet.make(NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString('another-access-token')),
})

const imported1DisconnectedOrcidRecord = new Events.PrereviewerDisconnectedTheirOrcidRecord({
  orcidId: imported1.orcidId,
  disconnectedAt: Temporal.Now.instant().subtract({ hours: 1 }),
})

const imported1ConnectedOrcidRecordAgain = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId: imported1.orcidId,
  connectedAt: Temporal.Now.instant().subtract({ minutes: 30 }),
  scopes: HashSet.make(NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString('access-token')),
})

const registered2ConnectedOrcidRecord = new Events.PrereviewerConnectedTheirOrcidRecord({
  orcidId: registered2.orcidId,
  connectedAt: Temporal.Now.instant().subtract({ hours: 30 }),
  scopes: HashSet.make(NonEmptyString('/read-limited')),
  accessToken: Option.some(NonEmptyString('access-token')),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], []],
  [
    'imported',
    [imported1],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'imported, request notifications',
    [imported1, imported1OptedInToReviewNotifications],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'opted-in',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'imported, request notifications opted out',
    [imported1, imported1OptedInToReviewNotifications, imported1OptedOutOfReviewNotifications],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'opted-out',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'imported, request notifications opted in again',
    [
      imported1,
      imported1OptedInToReviewNotifications,
      imported1OptedOutOfReviewNotifications,
      imported1OptedInAgainToReviewNotifications,
    ],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'opted-in',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'imported, ORCID record connection imported',
    [imported1, imported1RecordConnectionImported],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
    ],
  ],
  [
    'imported, ORCID record connection imported then disconnected',
    [imported1, imported1RecordConnectionImported, imported1DisconnectedOrcidRecord],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'disconnected',
      },
    ],
  ],
  [
    'imported, ORCID record connected',
    [imported1, imported1ConnectedOrcidRecord],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
    ],
  ],
  [
    'imported, ORCID record reconnected',
    [imported1, imported1ConnectedOrcidRecord, imported1ReconnectedOrcidRecord],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
    ],
  ],
  [
    'imported, ORCID record disconnected',
    [imported1, imported1ConnectedOrcidRecord, imported1DisconnectedOrcidRecord],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'disconnected',
      },
    ],
  ],
  [
    'imported, ORCID record connected again',
    [imported1, imported1ConnectedOrcidRecord, imported1DisconnectedOrcidRecord, imported1ConnectedOrcidRecordAgain],
    [
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
    ],
  ],
  [
    'multiple registered',
    [imported1, registered2, imported3],
    [
      {
        orcidId: imported3.orcidId,
        registeredAt: imported3.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
      {
        orcidId: registered2.orcidId,
        registeredAt: registered2.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'multiple registered, request notifications',
    [imported1, registered2, imported3, imported1OptedInToReviewNotifications, registered2OptedInToReviewNotifications],
    [
      {
        orcidId: imported3.orcidId,
        registeredAt: imported3.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'opted-in',
        orcidRecord: 'not-connected',
      },
      {
        orcidId: registered2.orcidId,
        registeredAt: registered2.registeredAt,
        requestNotifications: 'opted-in',
        orcidRecord: 'not-connected',
      },
    ],
  ],
  [
    'multiple registered, ORCID record connections',
    [imported1, registered2, imported3, imported1ConnectedOrcidRecord, registered2ConnectedOrcidRecord],
    [
      {
        orcidId: imported3.orcidId,
        registeredAt: imported3.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'not-connected',
      },
      {
        orcidId: imported1.orcidId,
        registeredAt: imported1.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
      {
        orcidId: registered2.orcidId,
        registeredAt: registered2.registeredAt,
        requestNotifications: 'not-opted-in',
        orcidRecord: 'connected',
      },
    ],
  ],
])('%s', (_name, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListAllPrereviewersForStats

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
