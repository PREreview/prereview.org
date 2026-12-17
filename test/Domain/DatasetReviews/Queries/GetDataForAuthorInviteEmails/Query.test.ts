import { Option, Result } from 'effect'
import * as DatasetReviews from '../../../../../src/Domain/DatasetReviews/index.ts'
import * as _ from '../../../../../src/Domain/DatasetReviews/Queries/GetDataForAuthorInviteEmails/Query.ts'
import * as Datasets from '../../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../../src/Domain/Events/Events.ts'
import { Doi, EmailAddress, Name, OrcidId, Uuid } from '../../../../../src/types/index.ts'
import { expect, test } from '../../../../vitest.ts'

const input = Uuid.Uuid('73b481b8-f33f-43f2-a29e-5be10401c09d') satisfies _.Input

const otherDatasetReviewId = Uuid.Uuid('f7b3a56e-d320-484c-8452-83a609357931')

const started = new Events.DatasetReviewWasStarted({
  authorId: OrcidId.OrcidId('0000-0002-1825-0097'),
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  datasetReviewId: input,
})
const personaChosen = new Events.PersonaForDatasetReviewWasChosen({ datasetReviewId: input, persona: 'pseudonym' })
const answeredYes = new Events.AnsweredIfOthersNeedToBeListedOnTheReview({ answer: 'yes', datasetReviewId: input })
const answeredNo = new Events.AnsweredIfOthersNeedToBeListedOnTheReview({ answer: 'no', datasetReviewId: input })
const invited1 = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId: input,
  invitationId: Uuid.Uuid('c4342f49-62f7-496f-9ce9-2c18e32a5cef'),
  contactDetails: Option.some({
    name: Name.Name('Josiah Carberry'),
    emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
  }),
})
const invited2 = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  datasetReviewId: input,
  invitationId: Uuid.Uuid('7f8a2a4e-0f8c-4d2b-9c5a-1b6e3d4f5a6b'),
  contactDetails: Option.some({
    name: Name.Name('Jean-Baptiste Botul'),
    emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
  }),
})
const invitedWithoutContactDetails = new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
  ...invited2,
  contactDetails: Option.none(),
})
const removed2 = new Events.InvitationToAppearOnADatasetReviewRemovedFromTheList({
  datasetReviewId: input,
  invitationId: invited2.invitationId,
})

const invitation1 = {
  invitationId: invited1.invitationId,
  name: Name.Name('Josiah Carberry'),
  emailAddress: EmailAddress.EmailAddress('jcarberry@example.com'),
}
const invitation2 = {
  invitationId: invited2.invitationId,
  name: Name.Name('Jean-Baptiste Botul'),
  emailAddress: EmailAddress.EmailAddress('jbbotul@example.com'),
}

const details = (
  persona: _.InvitationsToAppearDetails['author']['persona'],
  invitations: _.InvitationsToAppearDetails['invitations'],
): _.InvitationsToAppearDetails => ({
  author: { orcidId: started.authorId, persona },
  datasetId: started.datasetId,
  invitations,
})

test.each<[string, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', [], Result.fail(new DatasetReviews.UnknownDatasetReview({}))],
  [
    'another review',
    [new Events.DatasetReviewWasStarted({ ...started, datasetReviewId: otherDatasetReviewId })],
    Result.fail(new DatasetReviews.UnknownDatasetReview({})),
  ],
  ['started', [started], Result.succeed(details('public', []))],
  ['persona chosen', [started, personaChosen], Result.succeed(details('pseudonym', []))],
  ['others not listed', [started, answeredNo, invited1], Result.succeed(details('public', []))],
  [
    'invitations',
    [started, personaChosen, answeredYes, invited1, invited2],
    Result.succeed(details('pseudonym', [invitation1, invitation2])),
  ],
  [
    'an invitation removed',
    [started, answeredYes, invited1, invited2, removed2],
    Result.succeed(details('public', [invitation1])),
  ],
  [
    'an invitation without contact details',
    [started, answeredYes, invited1, invitedWithoutContactDetails],
    Result.succeed(details('public', [invitation1])),
  ],
  [
    'an invitation for another review',
    [
      started,
      answeredYes,
      new Events.InvitationToAppearOnADatasetReviewAddedToTheList({
        ...invited1,
        datasetReviewId: otherDatasetReviewId,
      }),
    ],
    Result.succeed(details('public', [])),
  ],
])('%s', (_name, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
