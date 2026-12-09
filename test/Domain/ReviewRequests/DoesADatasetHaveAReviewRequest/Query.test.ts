import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/DoesADatasetHaveAReviewRequest/Query.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')

const datasetId1 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const datasetId2 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.9ghx3ffhb') })

const now = Temporal.Now.instant()

const request1Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId1.value,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: request1Id,
})
const request1Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request1Id,
  subject: { type: 'dataset', id: datasetId1 },
})
const request1Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})
const request1Rejected = new Events.ReviewRequestWasRejected({
  rejectedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
  reason: 'unknown-work',
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'mistakenly-requested',
})
const request2Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 3 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId2.value,
  requester: Option.some({ name: Name.Name('Jean-Baptiste Botul') }),
  reviewRequestId: request2Id,
})
const request2Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request2Id,
  subject: { type: 'dataset', id: datasetId2 },
})
const request2Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request2Id,
})
const request3Id = Uuid.Uuid('0bd0b8f2-6d2f-4f3b-9e6d-5e1f0f9f1c2a')
const request4Id = Uuid.Uuid('1ce1c9a3-7e3a-4c5b-8f7e-6f2a1b0c2d3e')

const request3Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId1.value,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: request3Id,
})
const request3RecognizedAsADataset = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request3Id,
  subject: { type: 'dataset', id: datasetId1 },
})
const request3RecognizedAsAPreprint = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request3Id,
  subject: {
    type: 'preprint',
    id: new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/2024.01.01.12345') }),
  },
})
const request3Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request3Id,
})
const request3Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request3Id,
  reason: 'mistakenly-requested',
})
const request4Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId: datasetId1,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request4Id,
})
const request4Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request4Id,
})
const request4Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request4Id,
  reason: 'requester-changed-their-mind',
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { datasetId: datasetId1 }, [], false],
  ['started but not published', { datasetId: datasetId1 }, [request4Started], false],
  ['started and published', { datasetId: datasetId1 }, [request4Started, request4Published], true],
  [
    'started, published then withdrawn',
    { datasetId: datasetId1 },
    [request4Started, request4Published, request4Withdrawn],
    false,
  ],
  ['started and published for another dataset', { datasetId: datasetId2 }, [request4Started, request4Published], false],
  ['received but not accepted', { datasetId: datasetId1 }, [request1Received, request1Recognized], false],
  ['received and accepted', { datasetId: datasetId1 }, [request1Received, request1Recognized, request1Accepted], true],
  ['received and rejected', { datasetId: datasetId1 }, [request1Received, request1Recognized, request1Rejected], false],
  [
    'accepted then withdrawn',
    { datasetId: datasetId1 },
    [request1Received, request1Recognized, request1Accepted, request1Withdrawn],
    false,
  ],
  [
    'accepted for another dataset',
    { datasetId: datasetId1 },
    [request2Received, request2Recognized, request2Accepted],
    false,
  ],
  [
    'accepted for this and another dataset',
    { datasetId: datasetId2 },
    [request1Received, request1Recognized, request1Accepted, request2Received, request2Recognized, request2Accepted],
    true,
  ],
  [
    'withdrawn for this dataset but accepted for another',
    { datasetId: datasetId1 },
    [
      request1Received,
      request1Recognized,
      request1Accepted,
      request2Received,
      request2Recognized,
      request2Accepted,
      request1Withdrawn,
    ],
    false,
  ],
  ['recognized but not accepted', { datasetId: datasetId1 }, [request3Received, request3RecognizedAsADataset], false],
  [
    'recognized and accepted',
    { datasetId: datasetId1 },
    [request3Received, request3RecognizedAsADataset, request3Accepted],
    true,
  ],
  [
    'recognized, accepted then withdrawn',
    { datasetId: datasetId1 },
    [request3Received, request3RecognizedAsADataset, request3Accepted, request3Withdrawn],
    false,
  ],
  [
    'recognized and accepted for another dataset',
    { datasetId: datasetId2 },
    [request3Received, request3RecognizedAsADataset, request3Accepted],
    false,
  ],
  [
    'recognized as a preprint and accepted',
    { datasetId: datasetId1 },
    [request3Received, request3RecognizedAsAPreprint, request3Accepted],
    false,
  ],
])('Query (%s)', (_name, input, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.Query

  const state = Array.match(events, {
    onEmpty: () => initialState,
    onNonEmpty: events => updateStateWithEvents(initialState, events),
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
