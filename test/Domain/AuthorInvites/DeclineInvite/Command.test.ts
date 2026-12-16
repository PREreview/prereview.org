import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/DeclineInvite/Command.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const input = {
  invitationId: Uuid.Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
  reviewId: 12345,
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

const datasetReviewId = Uuid.Uuid('38655da9-3efb-43b7-9795-dcd6f69088e7')

const added = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId,
  invitationId: input.invitationId,
  contactDetails: Option.none(),
})

const addedForAnotherInvitation = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  ...added,
  invitationId: otherInvitationId,
})

const removed = new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList({
  datasetReviewId,
  invitationId: input.invitationId,
})

const publicationRequested = new Events.PublicationOfDatasetReviewWasRequested({ datasetReviewId })

const publicationOfAnotherReviewRequested = new Events.PublicationOfDatasetReviewWasRequested({
  datasetReviewId: Uuid.Uuid('ab10ab48-d3bf-4120-a517-49bdcb76d727'),
})

const datasetReviewInput = { ...input, reviewId: datasetReviewId } satisfies _.Input

const declinedForAnotherInvitation = new Events.AuthorInviteDeclined({ ...declined, invitationId: otherInvitationId })

const declinedNow = new Events.AuthorInviteDeclined({ invitationId: input.invitationId, declinedAt: input.declinedAt })

const preprintReviewId = Uuid.Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const uuidPreprintReviewInput = { ...input, reviewId: preprintReviewId } satisfies _.Input

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId,
  invitationId: input.invitationId,
  contactDetails: Option.none(),
})

const preprintReviewPublicationRequested = new Events.PublicationOfPreprintReviewWasRequested({
  preprintReviewId,
  requestedAt: Temporal.Instant.from('2026-12-14T09:00:00Z'),
})

const preprintReviewPublished = new Events.PreprintReviewWasPublished({
  preprintReviewId,
  publicationDate: Temporal.Instant.from('2026-12-14T09:30:00Z'),
})

const anotherPreprintReviewPublished = new Events.PreprintReviewWasPublished({
  preprintReviewId: Uuid.Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59'),
  publicationDate: Temporal.Instant.from('2026-12-14T09:30:00Z'),
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', input, [], Result.fail(new _.InvitationNotFound())],
  ['another invitation imported', input, [importedOpenForAnotherInvitation], Result.fail(new _.InvitationNotFound())],
  ['open invite imported', input, [importedOpen], Result.succeedSome(declinedNow)],
  [
    'open invite imported, another invitation declined',
    input,
    [importedOpen, declinedForAnotherInvitation],
    Result.succeedSome(declinedNow),
  ],
  ['declined invite imported', input, [importedDeclined], Result.succeedNone],
  ['open invite imported, then declined', input, [importedOpen, declined], Result.succeedNone],
  ['assigned invite imported', input, [importedAssigned], Result.fail(new _.InvitationHasBeenAccepted())],
  ['completed invite imported', input, [importedCompleted], Result.fail(new _.InvitationHasBeenAccepted())],
  [
    'open invite imported, then accepted',
    input,
    [importedOpen, accepted],
    Result.fail(new _.InvitationHasBeenAccepted()),
  ],
  [
    'added to a dataset review, publication requested',
    datasetReviewInput,
    [added, publicationRequested],
    Result.succeedSome(declinedNow),
  ],
  [
    'added to a dataset review, publication not requested',
    datasetReviewInput,
    [added],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a dataset review, publication of another review requested',
    datasetReviewInput,
    [added, publicationOfAnotherReviewRequested],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'another invitation added to a dataset review',
    datasetReviewInput,
    [addedForAnotherInvitation, publicationRequested],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a dataset review, then removed',
    datasetReviewInput,
    [added, removed, publicationRequested],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a dataset review, then declined',
    datasetReviewInput,
    [added, publicationRequested, declined],
    Result.succeedNone,
  ],
  [
    'added to a dataset review, then accepted',
    datasetReviewInput,
    [added, publicationRequested, accepted],
    Result.fail(new _.InvitationHasBeenAccepted()),
  ],
  [
    'added to a preprint review, published',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, preprintReviewPublicationRequested, preprintReviewPublished],
    Result.succeedSome(declinedNow),
  ],
  [
    'added to a preprint review, publication requested',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, preprintReviewPublicationRequested],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a preprint review, another review published',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, anotherPreprintReviewPublished],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a preprint review, published, then declined',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, preprintReviewPublished, declined],
    Result.succeedNone,
  ],
  [
    'added to a preprint review, published, then accepted',
    uuidPreprintReviewInput,
    [addedToAPreprintReview, preprintReviewPublished, accepted],
    Result.fail(new _.InvitationHasBeenAccepted()),
  ],
])('%s', (_name, input, events, expected) => {
  const { foldState, decide } = _.Command

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
