import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/DeclineInvite/Command.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
  declinedAt: Temporal.Instant.from('2026-12-15T10:00:00Z'),
} satisfies _.Input

const otherInvitationId = Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')

const importedOpen = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: input.invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Open', emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')) },
})

const importedOpenForAnotherInvitation = new Events.AuthorInviteForAPreprintReviewImported({
  ...importedOpen,
  invitationId: otherInvitationId,
})

const importedDeclined = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: input.invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Declined' },
})

const importedAssigned = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: input.invitationId,
  preprintReviewId: 12345,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')),
    orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
  },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: input.invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Completed', orcidId: OrcidId.OrcidId('0000-0002-1825-0097') },
})

const accepted = new Events.AuthorInviteAccepted({
  invitationId: input.invitationId,
  reviewId: Uuid.Uuid('38655da9-3efb-43b7-9795-dcd6f69088e7'),
  orcidId: OrcidId.OrcidId('0000-0002-1825-0097'),
  acceptedAt: Temporal.Instant.from('2026-12-14T10:00:00Z'),
})

const declined = new Events.AuthorInviteDeclined({
  invitationId: input.invitationId,
  declinedAt: Temporal.Instant.from('2026-12-14T10:00:00Z'),
})

const declinedForAnotherInvitation = new Events.AuthorInviteDeclined({ ...declined, invitationId: otherInvitationId })

test.each<[string, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], Result.fail(new _.InvitationNotFound())],
  ['another invitation imported', [importedOpenForAnotherInvitation], Result.fail(new _.InvitationNotFound())],
  ['open invite imported', [importedOpen], Result.succeedSome(new Events.AuthorInviteDeclined(input))],
  [
    'open invite imported, another invitation declined',
    [importedOpen, declinedForAnotherInvitation],
    Result.succeedSome(new Events.AuthorInviteDeclined(input)),
  ],
  ['declined invite imported', [importedDeclined], Result.succeedNone],
  ['open invite imported, then declined', [importedOpen, declined], Result.succeedNone],
  ['assigned invite imported', [importedAssigned], Result.fail(new _.InvitationHasBeenAccepted())],
  ['completed invite imported', [importedCompleted], Result.fail(new _.InvitationHasBeenAccepted())],
  ['open invite imported, then accepted', [importedOpen, accepted], Result.fail(new _.InvitationHasBeenAccepted())],
])('%s', (_name, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
