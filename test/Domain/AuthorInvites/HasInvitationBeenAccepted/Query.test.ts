import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/HasInvitationBeenAccepted/Query.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const invitationId = Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')
const otherInvitationId = Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')
const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')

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

const importedAssigned = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')),
    orcidId,
  },
})

const importedAssignedToSomeoneElse = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: {
    _tag: 'Assigned',
    emailAddress: Option.some(EmailAddress.EmailAddress('jcarberry@example.com')),
    orcidId: otherOrcidId,
  },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Completed', orcidId },
})

const importedCompletedBySomeoneElse = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId: 12345,
  status: { _tag: 'Completed', orcidId: otherOrcidId },
})

const acceptedOnThePreprintReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: 12345,
  orcidId,
  acceptedAt: Temporal.Instant.from('2026-12-15T10:00:00Z'),
})

const acceptedOnThePreprintReviewBySomeoneElse = new Events.AuthorInviteAccepted({
  ...acceptedOnThePreprintReview,
  orcidId: otherOrcidId,
})

const acceptedForAnotherInvitation = new Events.AuthorInviteAccepted({
  ...acceptedOnThePreprintReview,
  invitationId: otherInvitationId,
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

const acceptedOnTheDatasetReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: datasetReviewId,
  orcidId,
  acceptedAt: Temporal.Instant.from('2026-12-15T10:00:00Z'),
})

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId,
  invitationId,
  contactDetails: Option.none(),
})

const acceptedOnTheUuidPreprintReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: preprintReviewId,
  orcidId,
  acceptedAt: Temporal.Instant.from('2026-12-15T10:00:00Z'),
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new _.InvitationNotFound())],
  ['another invitation imported', [importedOpenForAnotherInvitation], Result.fail(new _.InvitationNotFound())],
  ['accepted without an imported invite', [acceptedOnThePreprintReview], Result.fail(new _.InvitationNotFound())],
  ['open invite imported', [importedOpen], Result.succeed(false)],
  ['open invite imported, then accepted', [importedOpen, acceptedOnThePreprintReview], Result.succeed(true)],
  [
    'open invite imported, then accepted by someone else',
    [importedOpen, acceptedOnThePreprintReviewBySomeoneElse],
    Result.succeed(false),
  ],
  [
    'open invite imported, another invitation accepted',
    [importedOpen, acceptedForAnotherInvitation],
    Result.succeed(false),
  ],
  ['declined invite imported', [importedDeclined], Result.succeed(false)],
  ['assigned invite imported', [importedAssigned], Result.succeed(true)],
  ['assigned invite imported, for someone else', [importedAssignedToSomeoneElse], Result.succeed(false)],
  ['completed invite imported', [importedCompleted], Result.succeed(true)],
  ['completed invite imported, by someone else', [importedCompletedBySomeoneElse], Result.succeed(false)],
  ['added to a dataset review', [addedToADatasetReview], Result.succeed(false)],
  [
    'added to a dataset review, then accepted',
    [addedToADatasetReview, acceptedOnTheDatasetReview],
    Result.succeed(true),
  ],
  [
    'added to a dataset review, then removed',
    [addedToADatasetReview, removedFromADatasetReview],
    Result.fail(new _.InvitationNotFound()),
  ],
  ['added to a preprint review', [addedToAPreprintReview], Result.succeed(false)],
  [
    'added to a preprint review, then accepted',
    [addedToAPreprintReview, acceptedOnTheUuidPreprintReview],
    Result.succeed(true),
  ],
  [
    'added to a preprint review, then accepted by someone else',
    [
      addedToAPreprintReview,
      new Events.AuthorInviteAccepted({ ...acceptedOnTheUuidPreprintReview, orcidId: otherOrcidId }),
    ],
    Result.succeed(false),
  ],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, { invitationId, orcidId })

  expect(actual).toStrictEqual(expected)
})
