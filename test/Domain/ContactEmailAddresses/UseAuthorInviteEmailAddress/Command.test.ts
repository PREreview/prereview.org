import { Option, Result } from 'effect'
import {
  AcceptedInvitationIsNotFound,
  ContactEmailAddressHasAlreadyBeenVerified,
} from '../../../../src/Domain/ContactEmailAddresses/Errors.ts'
import * as _ from '../../../../src/Domain/ContactEmailAddresses/UseAuthorInviteEmailAddress/Command.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import type * as Commands from '../../../../src/EventSourcing/Commands.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const inviteId = Uuid('47c7ab91-0935-4b5c-9c50-b260047315b0')

const chosenAt = Temporal.Now.instant()

const acceptedInvitationEmailAddress = EmailAddress('accepted@example.com')

const orcidId = OrcidId('0000-0002-1825-0097')
const differentOrcid = OrcidId('0000-0003-4921-6155')

const verifiedImported = new Events.ContactAddressImported({
  orcidId,
  contactAddressId: Uuid('4cd3642a-74d4-418d-a41d-d2edcd3dbcad'),
  emailAddress: Option.some(EmailAddress('josiah@example.com')),
  verificationStatus: 'verified',
})

const unverifiedImported = new Events.ContactAddressImported({
  orcidId,
  contactAddressId: Uuid('1a2c8e69-39c4-40b7-b3db-b941a74ba3e8'),
  emailAddress: Option.some(EmailAddress('josiah@example.com')),
  verificationStatus: 'unverified',
})

const verifiedAt = Temporal.Now.instant()

const verifiedPreviouslyUnverified = new Events.ContactAddressVerified({
  orcidId: unverifiedImported.orcidId,
  contactAddressId: unverifiedImported.contactAddressId,
  verifiedAt,
})

const addressRecorded = new Events.ContactAddressRecorded({
  orcidId,
  contactAddressId: Uuid('2487f220-bd30-4986-a362-429e1f6bdd60'),
  emailAddress: Option.some(EmailAddress('josiah@example.com')),
})

const addressVerified = new Events.ContactAddressVerified({
  orcidId: addressRecorded.orcidId,
  contactAddressId: addressRecorded.contactAddressId,
  verifiedAt,
})

const newerAddressRecorded = new Events.ContactAddressRecorded({
  orcidId: addressRecorded.orcidId,
  contactAddressId: Uuid('c70ba65f-96f2-4489-a1b5-43cbb41c6eff'),
  emailAddress: Option.some(EmailAddress('jc@example.com')),
})

const authorInviteAddressChosen = new Events.AuthorInviteEmailAddressChosenAsContactAddress({
  inviteId: Uuid('c6aed52a-0f7b-4d67-8fc9-64adaa4f9e38'),
  orcidId: addressRecorded.orcidId,
  emailAddress: Option.some(EmailAddress('jc@example.com')),
  chosenAt,
})

const inviteAdded = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  invitationId: inviteId,
  datasetReviewId: Uuid('fb93ef21-1539-4cc7-b8a9-beba28de40f8'),
  contactDetails: Option.some({
    name: Name('Josiah Carberry'),
    emailAddress: acceptedInvitationEmailAddress,
  }),
})

const inviteAccepted = new Events.AuthorInviteAccepted({
  invitationId: inviteAdded.invitationId,
  reviewId: Uuid('aa5a9513-d55d-4c5a-82ff-8990e63b9bad'),
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const anotherInvitationAccepted = new Events.AuthorInviteAccepted({
  invitationId: Uuid('0d1f7b0c-63c3-4a5a-9b44-c1e2c3a6a0f4'),
  reviewId: inviteAccepted.reviewId,
  orcidId: differentOrcid,
  acceptedAt: Temporal.Now.instant(),
})

const preprintReviewInviteImported = (status: Events.AuthorInviteForAPreprintReviewImported['status']) =>
  new Events.AuthorInviteForAPreprintReviewImported({ invitationId: inviteId, preprintReviewId: 12345, status })

const openImported = preprintReviewInviteImported({
  _tag: 'Open',
  emailAddress: Option.some(acceptedInvitationEmailAddress),
})

const openImportedWithoutAnEmailAddress = preprintReviewInviteImported({ _tag: 'Open', emailAddress: Option.none() })

const assignedImported = preprintReviewInviteImported({
  _tag: 'Assigned',
  emailAddress: Option.some(acceptedInvitationEmailAddress),
  orcidId,
})

const assignedToSomeoneElseImported = preprintReviewInviteImported({
  _tag: 'Assigned',
  emailAddress: Option.some(acceptedInvitationEmailAddress),
  orcidId: differentOrcid,
})

const completedImported = preprintReviewInviteImported({ _tag: 'Completed', orcidId })

const preprintReviewInviteAccepted = new Events.AuthorInviteAccepted({
  invitationId: inviteId,
  reviewId: 12345,
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const uuidPreprintReviewId = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  invitationId: inviteId,
  preprintReviewId: uuidPreprintReviewId,
  contactDetails: Option.some({
    name: Name('Josiah Carberry'),
    emailAddress: acceptedInvitationEmailAddress,
  }),
})

const uuidPreprintReviewInviteAccepted = new Events.AuthorInviteAccepted({
  invitationId: inviteId,
  reviewId: uuidPreprintReviewId,
  orcidId,
  acceptedAt: Temporal.Now.instant(),
})

const invitationEmailAddressChosen = Result.succeed(
  Option.some(
    new Events.AuthorInviteEmailAddressChosenAsContactAddress({
      inviteId,
      orcidId,
      emailAddress: Option.some(acceptedInvitationEmailAddress),
      chosenAt,
    }),
  ),
)

test.each<
  [
    string,
    ReadonlyArray<Events.Event>,
    _.Input,
    Result.Result<Option.Option<Events.Event>, _.Error | Commands.UnableToHandleCommand>,
  ]
>([
  ['no events', [], { orcidId, inviteId, chosenAt }, Result.fail(new AcceptedInvitationIsNotFound())],
  [
    'invitation not accepted',
    [inviteAdded],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'invitation accepted by someone else',
    [inviteAdded, inviteAccepted],
    { orcidId: differentOrcid, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'accepted invitation, no email address',
    [inviteAdded, inviteAccepted],
    { orcidId, inviteId, chosenAt },
    Result.succeed(
      Option.some(
        new Events.AuthorInviteEmailAddressChosenAsContactAddress({
          inviteId: inviteAccepted.invitationId,
          orcidId,
          emailAddress: Option.some(Option.getOrThrow(inviteAdded.contactDetails).emailAddress),
          chosenAt,
        }),
      ),
    ),
  ],
  [
    'accepted invitation, but already verified imported',
    [inviteAdded, inviteAccepted, verifiedImported],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
  [
    'accepted invitation, but already unverified imported',
    [inviteAdded, inviteAccepted, unverifiedImported],
    { orcidId, inviteId, chosenAt },
    Result.succeed(
      Option.some(
        new Events.AuthorInviteEmailAddressChosenAsContactAddress({
          inviteId: inviteAccepted.invitationId,
          orcidId,
          emailAddress: Option.some(Option.getOrThrow(inviteAdded.contactDetails).emailAddress),
          chosenAt,
        }),
      ),
    ),
  ],
  [
    'accepted invitation, but already verified after imported unverified',
    [inviteAdded, inviteAccepted, unverifiedImported, verifiedPreviouslyUnverified],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
  [
    'accepted invitation, but already verified recorded',
    [inviteAdded, inviteAccepted, addressRecorded, addressVerified],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
  [
    'accepted invitation, but already unverified recorded',
    [inviteAdded, inviteAccepted, addressRecorded],
    { orcidId, inviteId, chosenAt },
    Result.succeed(
      Option.some(
        new Events.AuthorInviteEmailAddressChosenAsContactAddress({
          inviteId: inviteAccepted.invitationId,
          orcidId,
          emailAddress: Option.some(Option.getOrThrow(inviteAdded.contactDetails).emailAddress),
          chosenAt,
        }),
      ),
    ),
  ],
  [
    'accepted invitation, but already used another invite email address',
    [inviteAdded, inviteAccepted, authorInviteAddressChosen],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
  [
    'accepted invitation, newer address recorded',
    [inviteAdded, inviteAccepted, authorInviteAddressChosen, newerAddressRecorded],
    { orcidId, inviteId, chosenAt },
    Result.succeed(
      Option.some(
        new Events.AuthorInviteEmailAddressChosenAsContactAddress({
          inviteId: inviteAccepted.invitationId,
          orcidId,
          emailAddress: Option.some(Option.getOrThrow(inviteAdded.contactDetails).emailAddress),
          chosenAt,
        }),
      ),
    ),
  ],
  [
    'accepted invitation, another invitation accepted by someone else',
    [inviteAdded, inviteAccepted, anotherInvitationAccepted],
    { orcidId, inviteId, chosenAt },
    invitationEmailAddressChosen,
  ],
  [
    'open preprint review invitation imported, not accepted',
    [openImported],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'open preprint review invitation imported, then accepted',
    [openImported, preprintReviewInviteAccepted],
    { orcidId, inviteId, chosenAt },
    invitationEmailAddressChosen,
  ],
  [
    'open preprint review invitation imported without an email address, then accepted',
    [openImportedWithoutAnEmailAddress, preprintReviewInviteAccepted],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'assigned preprint review invitation imported',
    [assignedImported],
    { orcidId, inviteId, chosenAt },
    invitationEmailAddressChosen,
  ],
  [
    'preprint review invitation imported as assigned to someone else',
    [assignedToSomeoneElseImported],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'completed preprint review invitation imported',
    [completedImported],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'assigned preprint review invitation imported, but already verified',
    [assignedImported, addressRecorded, addressVerified],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
  [
    'UUID preprint review invitation accepted',
    [addedToAPreprintReview, uuidPreprintReviewInviteAccepted],
    { orcidId, inviteId, chosenAt },
    invitationEmailAddressChosen,
  ],
  [
    'UUID preprint review invitation not accepted',
    [addedToAPreprintReview],
    { orcidId, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'UUID preprint review invitation accepted by someone else',
    [addedToAPreprintReview, uuidPreprintReviewInviteAccepted],
    { orcidId: differentOrcid, inviteId, chosenAt },
    Result.fail(new AcceptedInvitationIsNotFound()),
  ],
  [
    'UUID preprint review invitation accepted, but already verified',
    [verifiedImported, addedToAPreprintReview, uuidPreprintReviewInviteAccepted],
    { orcidId, inviteId, chosenAt },
    Result.fail(new ContactEmailAddressHasAlreadyBeenVerified()),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
