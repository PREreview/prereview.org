import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetReviewRequestReadyToBePublished/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const contactAddressId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const inviteId = Uuid.Uuid('33389df7-6e3d-4507-a59e-3215d82e2375')

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const datasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const emailAddress = Option.some(EmailAddress.EmailAddress('jcarberry@example.com'))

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
const publicChosen = new Events.PersonaForAReviewRequestWasChosen({ reviewRequestId, persona: 'public' })
const pseudonymChosen = new Events.PersonaForAReviewRequestWasChosen({ reviewRequestId, persona: 'pseudonym' })
const contactAddressRecorded = new Events.ContactAddressRecorded({
  contactAddressId,
  emailAddress,
  orcidId: requesterId,
})
const contactAddressVerified = new Events.ContactAddressVerified({
  contactAddressId,
  orcidId: requesterId,
  verifiedAt: now.subtract({ minutes: 30 }),
})
const verifiedContactAddressImported = new Events.ContactAddressImported({
  contactAddressId,
  emailAddress,
  orcidId: requesterId,
  verificationStatus: 'verified',
})
const unverifiedContactAddressImported = new Events.ContactAddressImported({
  contactAddressId,
  emailAddress,
  orcidId: requesterId,
  verificationStatus: 'unverified',
})
const authorInviteEmailAddressChosen = new Events.AuthorInviteEmailAddressChosenAsContactAddress({
  emailAddress,
  inviteId,
  orcidId: requesterId,
  chosenAt: now.subtract({ minutes: 30 }),
})
const optedIn = new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: requesterId,
  optedInAt: now.subtract({ minutes: 20 }),
})
const optedOut = new Events.PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: requesterId,
  optedOutAt: now.subtract({ minutes: 20 }),
})
const otherContactAddressVerified = new Events.ContactAddressImported({
  contactAddressId,
  emailAddress,
  orcidId: otherRequesterId,
  verificationStatus: 'verified',
})
const otherOptedIn = new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: otherRequesterId,
  optedInAt: now.subtract({ minutes: 20 }),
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
    [startedForAPreprint, publicChosen, otherContactAddressVerified, otherOptedIn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'withdrawn',
    input,
    [startedForAPreprint, publicChosen, contactAddressRecorded, contactAddressVerified, optedIn, published, withdrawn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'published for a preprint',
    input,
    [startedForAPreprint, publicChosen, contactAddressRecorded, contactAddressVerified, optedIn, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({ subject: preprintId })),
  ],
  [
    'published for a dataset',
    input,
    [startedForADataset, publicChosen, contactAddressRecorded, contactAddressVerified, optedIn, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({ subject: datasetId })),
  ],
  [
    'only started',
    input,
    [startedForAPreprint],
    Result.fail(
      new ReviewRequests.ReviewRequestNotReadyToBePublished({
        missing: ['PersonaForAReviewRequestWasChosen', 'ContactAddressVerified', 'DecisionOnReviewNotifications'],
      }),
    ),
  ],
  [
    'persona chosen',
    input,
    [startedForAPreprint, publicChosen],
    Result.fail(
      new ReviewRequests.ReviewRequestNotReadyToBePublished({
        missing: ['ContactAddressVerified', 'DecisionOnReviewNotifications'],
      }),
    ),
  ],
  [
    'contact address not verified',
    input,
    [startedForAPreprint, publicChosen, contactAddressRecorded, optedIn],
    Result.fail(new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['ContactAddressVerified'] })),
  ],
  [
    'unverified contact address imported',
    input,
    [startedForAPreprint, publicChosen, unverifiedContactAddressImported, optedIn],
    Result.fail(new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['ContactAddressVerified'] })),
  ],
  [
    'no decision on notifications',
    input,
    [startedForAPreprint, publicChosen, contactAddressRecorded, contactAddressVerified],
    Result.fail(new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['DecisionOnReviewNotifications'] })),
  ],
  [
    'someone else’s contact address and decision',
    input,
    [startedForAPreprint, publicChosen, otherContactAddressVerified, otherOptedIn],
    Result.fail(
      new ReviewRequests.ReviewRequestNotReadyToBePublished({
        missing: ['ContactAddressVerified', 'DecisionOnReviewNotifications'],
      }),
    ),
  ],
  [
    'ready for a preprint',
    input,
    [startedForAPreprint, publicChosen, contactAddressRecorded, contactAddressVerified, optedIn],
    Result.succeed({ subject: preprintId, persona: 'public' }),
  ],
  [
    'ready for a dataset',
    input,
    [startedForADataset, publicChosen, verifiedContactAddressImported, optedOut],
    Result.succeed({ subject: datasetId, persona: 'public' }),
  ],
  [
    'persona changed',
    input,
    [startedForAPreprint, publicChosen, pseudonymChosen, contactAddressRecorded, contactAddressVerified, optedIn],
    Result.succeed({ subject: preprintId, persona: 'pseudonym' }),
  ],
  [
    'author invite email address chosen',
    input,
    [startedForAPreprint, publicChosen, authorInviteEmailAddressChosen, optedOut],
    Result.succeed({ subject: preprintId, persona: 'public' }),
  ],
  [
    'new contact address recorded after verifying',
    input,
    [
      startedForAPreprint,
      publicChosen,
      contactAddressRecorded,
      contactAddressVerified,
      contactAddressRecorded,
      optedIn,
    ],
    Result.fail(new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: ['ContactAddressVerified'] })),
  ],
])('%s', (_name, input, events, expected) => {
  const actual = _.Query.query(events, input)

  expect(actual).toStrictEqual(expected)
})
