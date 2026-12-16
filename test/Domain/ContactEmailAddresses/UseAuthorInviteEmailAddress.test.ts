import { LibsqlClient } from '@effect/sql-libsql'
import { Array, Effect, Option, pipe, Result, Stream, Struct } from 'effect'
import { AcceptedInvitationIsNotFound } from '../../../src/Domain/ContactEmailAddresses/Errors.ts'
import * as _ from '../../../src/Domain/ContactEmailAddresses/UseAuthorInviteEmailAddress.ts'
import * as Events from '../../../src/Domain/Events/Events.ts'
import { Event } from '../../../src/Domain/Events/Events.ts'
import { EventStore } from '../../../src/Domain/Events/EventStore.ts'
import { make as makeSqlEventStore } from '../../../src/EventSourcing/SqlEventStore.ts'
import { layer as sqlSensitiveDataStoreLayer } from '../../../src/EventSourcing/SqlSensitiveDataStore.ts'
import { EmailAddress } from '../../../src/types/EmailAddress.ts'
import { Name } from '../../../src/types/Name.ts'
import { OrcidId } from '../../../src/types/OrcidId.ts'
import { Uuid, layer as uuidLayer } from '../../../src/types/Uuid.ts'
import { expect, it } from '../../vitest.ts'

const openInvitationId = Uuid('72ec8ae8-7f4f-4efa-9693-53e2772437be')
const acceptedInvitationId = Uuid('47c7ab91-0935-4b5c-9c50-b260047315b0')
const declinedInvitationId = Uuid('34828a99-32f6-4255-ae4f-610a943389b4')
const importedInvitationId = Uuid('2c8bd2f3-1f0e-4f1b-9a52-63a1bce0a7d1')
const datasetReviewInvitationId = Uuid('a9c3ef50-2c55-4b43-a8d1-0c1f0ad1d3e2')
const importedInvitationAssignedToSomeoneElseId = Uuid('d4f3c8b1-7e65-4f0c-b4a8-1e2f3a4b5c6d')

const orcidId = OrcidId('0000-0002-1825-0097')
const someoneElseOrcidId = OrcidId('0000-0002-5753-2556')

it.effect.each<[string, _.Input, Result.Result<void, _.Error>, ReadonlyArray<Event['_tag']>]>([
  [
    'open invitation imported, then accepted',
    { orcidId, inviteId: acceptedInvitationId },
    Result.void,
    ['AuthorInviteEmailAddressChosenAsContactAddress'],
  ],
  [
    'assigned invitation imported',
    { orcidId, inviteId: importedInvitationId },
    Result.void,
    ['AuthorInviteEmailAddressChosenAsContactAddress'],
  ],
  [
    'dataset review invitation',
    { orcidId, inviteId: datasetReviewInvitationId },
    Result.void,
    ['AuthorInviteEmailAddressChosenAsContactAddress'],
  ],
  [
    'assigned invitation imported, accepted by someone else',
    { orcidId, inviteId: importedInvitationAssignedToSomeoneElseId },
    Result.fail(new AcceptedInvitationIsNotFound()),
    [],
  ],
  [
    'open invitation imported',
    { orcidId, inviteId: openInvitationId },
    Result.fail(new AcceptedInvitationIsNotFound()),
    [],
  ],
  [
    'declined invitation imported',
    { orcidId, inviteId: declinedInvitationId },
    Result.fail(new AcceptedInvitationIsNotFound()),
    [],
  ],
])('%s', ([, input, expectedReturn, expectedEvents]) =>
  Effect.gen(function* () {
    const eventStore = yield* makeSqlEventStore(Event)

    yield* Effect.forEach(
      [
        new Events.AuthorInviteForAPreprintReviewImported({
          invitationId: openInvitationId,
          preprintReviewId: 1234,
          status: { _tag: 'Open', emailAddress: Option.some(EmailAddress('open@example.com')) },
        }),
        new Events.AuthorInviteForAPreprintReviewImported({
          invitationId: acceptedInvitationId,
          preprintReviewId: 1234,
          status: { _tag: 'Open', emailAddress: Option.some(EmailAddress('accepted@example.com')) },
        }),
        new Events.AuthorInviteAccepted({
          invitationId: acceptedInvitationId,
          reviewId: 1234,
          orcidId,
          acceptedAt: Temporal.Now.instant(),
        }),
        new Events.AuthorInviteForAPreprintReviewImported({
          invitationId: declinedInvitationId,
          preprintReviewId: 1234,
          status: { _tag: 'Declined' },
        }),
        new Events.AuthorInviteForAPreprintReviewImported({
          invitationId: importedInvitationId,
          preprintReviewId: 1234,
          status: { _tag: 'Assigned', emailAddress: Option.some(EmailAddress('imported@example.com')), orcidId },
        }),
        new Events.AuthorInviteForAPreprintReviewImported({
          invitationId: importedInvitationAssignedToSomeoneElseId,
          preprintReviewId: 1234,
          status: {
            _tag: 'Assigned',
            emailAddress: Option.some(EmailAddress('imported-someone-else@example.com')),
            orcidId: someoneElseOrcidId,
          },
        }),
        new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
          invitationId: datasetReviewInvitationId,
          datasetReviewId: Uuid('fb93ef21-1539-4cc7-b8a9-beba28de40f8'),
          contactDetails: Option.some({
            name: Name('Josiah Carberry'),
            emailAddress: EmailAddress('dataset@example.com'),
          }),
        }),
        new Events.AuthorInviteAccepted({
          invitationId: datasetReviewInvitationId,
          reviewId: Uuid('fb93ef21-1539-4cc7-b8a9-beba28de40f8'),
          orcidId,
          acceptedAt: Temporal.Now.instant(),
        }),
      ],
      eventStore.append,
    )
    const cursor = yield* eventStore.latestCursor

    const actualReturn = yield* Effect.result(
      _.UseAuthorInviteEmailAddress(input).pipe(Effect.provideService(EventStore, eventStore)),
    )
    const actualEvents = yield* pipe(
      Stream.runCollect(eventStore.since(cursor)),
      Effect.map(Array.flatMap(Array.map(Struct.get('event')))),
      Effect.map(Array.map(event => event._tag)),
    )

    expect(actualReturn).toStrictEqual(expectedReturn)
    expect(actualEvents).toStrictEqual(expectedEvents)
  }).pipe(
    Effect.provide(sqlSensitiveDataStoreLayer),
    Effect.provide([uuidLayer, LibsqlClient.layer({ url: ':memory:' })]),
  ),
)
