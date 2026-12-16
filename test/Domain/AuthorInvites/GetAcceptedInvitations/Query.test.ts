import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/GetAcceptedInvitations/Query.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const invitationId = Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36')
const otherInvitationId = Uuid.Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')
const orcidId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherOrcidId = OrcidId.OrcidId('0000-0002-6109-0367')
const emailAddress = EmailAddress.EmailAddress('jcarberry@example.com')
const datasetReviewId = Uuid.Uuid('2c4981b5-ec9e-4535-88eb-3623e30b8ab9')
const preprintReviewId = 12345

const datasetReviewInput = { reviewId: datasetReviewId, orcidId } satisfies _.Input
const preprintReviewInput = { reviewId: preprintReviewId, orcidId } satisfies _.Input

const added = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId,
  invitationId,
  contactDetails: Option.some({ name: Name.Name('Josiah Carberry'), emailAddress }),
})

const addedWithoutContactDetails = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  ...added,
  contactDetails: Option.none(),
})

const acceptedOnDatasetReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: datasetReviewId,
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const acceptedBySomeoneElse = new Events.AuthorInviteAccepted({
  ...acceptedOnDatasetReview,
  invitationId: otherInvitationId,
  orcidId: otherOrcidId,
})

const otherEmailAddress = EmailAddress.EmailAddress('josiah@example.com')

const otherAdded = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId,
  invitationId: otherInvitationId,
  contactDetails: Option.some({ name: Name.Name('Josiah Carberry'), emailAddress: otherEmailAddress }),
})

const otherAcceptedOnDatasetReview = new Events.AuthorInviteAccepted({
  ...acceptedOnDatasetReview,
  invitationId: otherInvitationId,
})

const importedOpen = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId,
  status: { _tag: 'Open', emailAddress: Option.some(emailAddress) },
})

const importedAssigned = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId,
  status: { _tag: 'Assigned', emailAddress: Option.some(emailAddress), orcidId },
})

const importedAssignedToSomeoneElse = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: otherInvitationId,
  preprintReviewId,
  status: { _tag: 'Assigned', emailAddress: Option.some(emailAddress), orcidId: otherOrcidId },
})

const importedCompleted = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId,
  preprintReviewId,
  status: { _tag: 'Completed', orcidId },
})

const acceptedOnPreprintReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: preprintReviewId,
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const uuidPreprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const uuidPreprintReviewInput = { reviewId: uuidPreprintReviewId, orcidId } satisfies _.Input

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId: uuidPreprintReviewId,
  invitationId,
  contactDetails: Option.some({ name: Name.Name('Josiah Carberry'), emailAddress }),
})

const acceptedOnUuidPreprintReview = new Events.AuthorInviteAccepted({
  invitationId,
  reviewId: uuidPreprintReviewId,
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', datasetReviewInput, [], Result.fail(new _.InvitationNotFound())],
  ['dataset review invitation not accepted', datasetReviewInput, [added], Result.fail(new _.InvitationNotFound())],
  [
    'dataset review invitation accepted',
    datasetReviewInput,
    [added, acceptedOnDatasetReview],
    Result.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
  ],
  [
    'dataset review invitation without contact details accepted',
    datasetReviewInput,
    [addedWithoutContactDetails, acceptedOnDatasetReview],
    Result.succeed([{ invitationId, emailAddress: Option.none() }]),
  ],
  [
    'dataset review invitation accepted by someone else',
    datasetReviewInput,
    [added, acceptedBySomeoneElse],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'two dataset review invitations accepted',
    datasetReviewInput,
    [added, otherAdded, acceptedOnDatasetReview, otherAcceptedOnDatasetReview],
    Result.succeed([
      { invitationId, emailAddress: Option.some(emailAddress) },
      { invitationId: otherInvitationId, emailAddress: Option.some(otherEmailAddress) },
    ]),
  ],
  [
    'preprint review invitation imported, not accepted',
    preprintReviewInput,
    [importedOpen],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'preprint review invitation imported, then accepted',
    preprintReviewInput,
    [importedOpen, acceptedOnPreprintReview],
    Result.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
  ],
  [
    'preprint review invitation imported as assigned',
    preprintReviewInput,
    [importedAssigned],
    Result.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
  ],
  [
    'preprint review invitation imported as assigned to someone else',
    preprintReviewInput,
    [importedAssignedToSomeoneElse],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'preprint review invitation imported as completed',
    preprintReviewInput,
    [importedCompleted],
    Result.succeed([{ invitationId, emailAddress: Option.none() }]),
  ],
  [
    'preprint review invitation imported as assigned, another accepted',
    preprintReviewInput,
    [
      importedAssigned,
      new Events.AuthorInviteForAPreprintReviewImported({
        invitationId: otherInvitationId,
        preprintReviewId,
        status: { _tag: 'Open', emailAddress: Option.some(otherEmailAddress) },
      }),
      new Events.AuthorInviteAccepted({ ...acceptedOnPreprintReview, invitationId: otherInvitationId }),
    ],
    Result.succeed([
      { invitationId, emailAddress: Option.some(emailAddress) },
      { invitationId: otherInvitationId, emailAddress: Option.some(otherEmailAddress) },
    ]),
  ],
  [
    'accepted on another review',
    { ...preprintReviewInput, reviewId: 54321 },
    [importedOpen, acceptedOnPreprintReview],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'UUID preprint review invitation not accepted',
    uuidPreprintReviewInput,
    [addedToAPreprintReview],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'UUID preprint review invitation accepted',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, acceptedOnUuidPreprintReview],
    Result.succeed([{ invitationId, emailAddress: Option.some(emailAddress) }]),
  ],
  [
    'UUID preprint review invitation without contact details accepted',
    uuidPreprintReviewInput,
    [
      new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
        ...addedToAPreprintReview,
        contactDetails: Option.none(),
      }),
      acceptedOnUuidPreprintReview,
    ],
    Result.succeed([{ invitationId, emailAddress: Option.none() }]),
  ],
  [
    'UUID preprint review invitation accepted by someone else',
    uuidPreprintReviewInput,
    [
      addedToAPreprintReview,
      new Events.AuthorInviteAccepted({ ...acceptedOnUuidPreprintReview, orcidId: otherOrcidId }),
    ],
    Result.fail(new _.InvitationNotFound()),
  ],
])('%s', (_name, input, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
