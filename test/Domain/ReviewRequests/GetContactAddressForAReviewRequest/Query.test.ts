import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetContactAddressForAReviewRequest/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const contactAddressId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const otherContactAddressId = Uuid.Uuid('452eb59b-5f3a-45b1-9822-40e86d27ef3f')
const inviteId = Uuid.Uuid('33389df7-6e3d-4507-a59e-3215d82e2375')

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const datasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const emailAddress = EmailAddress.EmailAddress('jcarberry@example.com')
const otherEmailAddress = EmailAddress.EmailAddress('josiah@example.com')

const now = Temporal.Now.instant()

const startedForAPreprint = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  preprintId,
  requesterId,
  reviewRequestId,
})
const startedForADataset = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId,
  requesterId,
  reviewRequestId,
})
const contactAddressRecorded = new Events.ContactAddressRecorded({
  contactAddressId,
  emailAddress: Option.some(emailAddress),
  orcidId: requesterId,
})
const contactAddressVerified = new Events.ContactAddressVerified({
  contactAddressId,
  orcidId: requesterId,
  verifiedAt: now.subtract({ minutes: 30 }),
})
const otherContactAddressRecorded = new Events.ContactAddressRecorded({
  contactAddressId: otherContactAddressId,
  emailAddress: Option.some(otherEmailAddress),
  orcidId: requesterId,
})
const contactAddressImported = (verificationStatus: 'verified' | 'unverified') =>
  new Events.ContactAddressImported({
    contactAddressId,
    emailAddress: Option.some(emailAddress),
    orcidId: requesterId,
    verificationStatus,
  })
const forgottenContactAddressImported = new Events.ContactAddressImported({
  contactAddressId,
  emailAddress: Option.none(),
  orcidId: requesterId,
  verificationStatus: 'verified',
})
const authorInviteEmailAddressChosen = new Events.AuthorInviteEmailAddressChosenAsContactAddress({
  emailAddress: Option.some(emailAddress),
  inviteId,
  orcidId: requesterId,
  chosenAt: now.subtract({ minutes: 30 }),
})
const someoneElsesContactAddress = new Events.ContactAddressImported({
  contactAddressId,
  emailAddress: Option.some(emailAddress),
  orcidId: otherRequesterId,
  verificationStatus: 'verified',
})
const published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ minutes: 10 }),
  reviewRequestId,
})
const withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 5 }),
  reviewRequestId,
  reason: 'requester-changed-their-mind',
})

const input = { reviewRequestId, requesterId } satisfies _.Input

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  [
    'someone else’s review request',
    { reviewRequestId, requesterId: otherRequesterId },
    [startedForAPreprint, someoneElsesContactAddress],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'withdrawn',
    input,
    [startedForAPreprint, published, withdrawn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'published',
    input,
    [startedForAPreprint, contactAddressRecorded, contactAddressVerified, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})),
  ],
  ['no contact address', input, [startedForAPreprint], Result.succeed(new _.NoContactAddress())],
  [
    'someone else’s contact address',
    input,
    [startedForAPreprint, someoneElsesContactAddress],
    Result.succeed(new _.NoContactAddress()),
  ],
  [
    'recorded',
    input,
    [startedForADataset, contactAddressRecorded],
    Result.succeed(new _.UnverifiedContactAddress({ value: emailAddress })),
  ],
  [
    'verified',
    input,
    [startedForADataset, contactAddressRecorded, contactAddressVerified],
    Result.succeed(new _.VerifiedContactAddress({ value: emailAddress })),
  ],
  [
    'another address recorded after verifying',
    input,
    [startedForAPreprint, contactAddressRecorded, contactAddressVerified, otherContactAddressRecorded],
    Result.succeed(new _.UnverifiedContactAddress({ value: otherEmailAddress })),
  ],
  [
    'imported as verified',
    input,
    [startedForAPreprint, contactAddressImported('verified')],
    Result.succeed(new _.VerifiedContactAddress({ value: emailAddress })),
  ],
  [
    'imported as unverified',
    input,
    [startedForAPreprint, contactAddressImported('unverified')],
    Result.succeed(new _.UnverifiedContactAddress({ value: emailAddress })),
  ],
  [
    'imported but forgotten',
    input,
    [startedForAPreprint, forgottenContactAddressImported],
    Result.succeed(new _.NoContactAddress()),
  ],
  [
    'author invite email address chosen',
    input,
    [startedForAPreprint, authorInviteEmailAddressChosen],
    Result.succeed(new _.VerifiedContactAddress({ value: emailAddress })),
  ],
])('%s', (_name, input, events, expected) => {
  const actual = _.Query.query(events, input)

  expect(actual).toStrictEqual(expected)
})
