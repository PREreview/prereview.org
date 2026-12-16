import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/HasInvitationBeenDeclined/Query.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const invitationId = Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')
const otherInvitationId = Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')

const importedOpen = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Open', emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')) },
})

const importedOpenForAnotherInvitation = new Events.AuthorInviteForAPreprintReviewImported({
  ...importedOpen,
  invitationId: otherInvitationId,
})

const importedDeclined = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Declined' },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Completed', orcidId: OrcidId.OrcidId('0000-0002-1825-0097') },
})

const datasetReviewId = Uuid.Uuid('38655da9-3efb-43b7-9795-dcd6f69088e7')

const addedToADatasetReview = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId,
  invitationId,
  contactDetails: Option.none(),
})

const removedFromADatasetReview = new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList({
  datasetReviewId,
  invitationId,
})

const declined = new Events.AuthorInviteDeclined({
  invitationId,
  declinedAt: Temporal.Instant.from('2026-12-15T10:00:00Z'),
})

const declinedForAnotherInvitation = new Events.AuthorInviteDeclined({ ...declined, invitationId: otherInvitationId })

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5'),
  invitationId,
  contactDetails: Option.none(),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new _.InvitationNotFound())],
  ['another invitation imported', [importedOpenForAnotherInvitation], Result.fail(new _.InvitationNotFound())],
  ['declined without an imported invite', [declined], Result.fail(new _.InvitationNotFound())],
  ['open invite imported', [importedOpen], Result.succeed(false)],
  [
    'open invite imported, another invitation declined',
    [importedOpen, declinedForAnotherInvitation],
    Result.succeed(false),
  ],
  ['open invite imported, then declined', [importedOpen, declined], Result.succeed(true)],
  ['declined invite imported', [importedDeclined], Result.succeed(true)],
  ['completed invite imported', [importedCompleted], Result.succeed(false)],
  ['added to a dataset review', [addedToADatasetReview], Result.succeed(false)],
  [
    'added to a dataset review, then removed',
    [addedToADatasetReview, removedFromADatasetReview],
    Result.fail(new _.InvitationNotFound()),
  ],
  ['added to a preprint review', [addedToAPreprintReview], Result.succeed(false)],
  ['added to a preprint review, then declined', [addedToAPreprintReview, declined], Result.succeed(true)],
  [
    'added to a preprint review, another invitation declined',
    [addedToAPreprintReview, declinedForAnotherInvitation],
    Result.succeed(false),
  ],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, invitationId)

  expect(actual).toStrictEqual(expected)
})
