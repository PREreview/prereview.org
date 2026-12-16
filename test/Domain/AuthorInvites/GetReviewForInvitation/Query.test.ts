import { Option, Result } from 'effect'
import * as _ from '../../../../src/Domain/AuthorInvites/GetReviewForInvitation/Query.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const input: _.Input = Uuid('2c4981b5-ec9e-4535-88eb-3623e30b8ab9')

const inputDifferentInvitationId: _.Input = Uuid('61cdf2dc-5ec2-403c-8a92-5e1c89c1d5e3')

const reviewId = Uuid('38655da9-3efb-43b7-9795-dcd6f69088e7')

const added = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId: reviewId,
  invitationId: input,
  contactDetails: Option.none(),
})

const removed = new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList({
  datasetReviewId: reviewId,
  invitationId: input,
})

const removedDifferentInvitation = new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList({
  datasetReviewId: reviewId,
  invitationId: inputDifferentInvitationId,
})

const imported = new Events.AuthorInviteForAPreprintReviewImported({
  invitationId: input,
  preprintReviewId: 12345,
  status: { _tag: 'Open', emailAddress: Option.some(EmailAddress('jcarberry@example.com')) },
})

const preprintReviewId = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const addedToAPreprintReview = new Events.InvitationToAppearOnAPreprintReviewAddedToTheList({
  preprintReviewId,
  invitationId: input,
  contactDetails: Option.none(),
})

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], Result.fail(new _.InvitationNotFound())],
  ['added', input, [added], Result.succeed({ type: 'dataset', id: reviewId })],
  ['added, different invitation ID', inputDifferentInvitationId, [added], Result.fail(new _.InvitationNotFound())],
  ['added, then removed', input, [added, removed], Result.fail(new _.InvitationNotFound())],
  [
    'added, then a different invitation removed',
    input,
    [added, removedDifferentInvitation],
    Result.succeed({ type: 'dataset', id: reviewId }),
  ],
  [
    'imported for a preprint review',
    input,
    [imported],
    Result.succeed({ type: 'preprint', id: imported.preprintReviewId }),
  ],
  [
    'imported for a preprint review, different invitation ID',
    inputDifferentInvitationId,
    [imported],
    Result.fail(new _.InvitationNotFound()),
  ],
  [
    'added to a preprint review',
    input,
    [addedToAPreprintReview],
    Result.succeed({ type: 'preprint', id: preprintReviewId }),
  ],
  [
    'added to a preprint review, different invitation ID',
    inputDifferentInvitationId,
    [addedToAPreprintReview],
    Result.fail(new _.InvitationNotFound()),
  ],
])('%s', (_name, input, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
