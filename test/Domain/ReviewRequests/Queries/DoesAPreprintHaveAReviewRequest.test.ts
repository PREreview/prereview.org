import { Temporal } from '@js-temporal/polyfill'
import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Queries/DoesAPreprintHaveAReviewRequest.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requester1 = { name: Name.Name('Josiah Carberry') }
const requester2 = { name: Name.Name('Jean-Baptiste Botul') }
const requester3 = { name: Name.Name('Arne Saknussemm') }
const requester4 = { name: Name.Name('Axel Lidenbrock') }

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const request3Id = Uuid.Uuid('33389df7-6e3d-4507-a59e-3215d82e2375')
const request4Id = Uuid.Uuid('452eb59b-5f3a-45b1-9822-40e86d27ef3f')
const request5Id = Uuid.Uuid('94cb8a68-a61f-49d7-b8cb-90c75787a3bc')
const request6Id = Uuid.Uuid('46a5b91d-2719-4a76-b894-49f669f9cc14')
const request7Id = Uuid.Uuid('6b1c8df6-0bb2-4c5b-82a1-af654de00e3d')
const request8Id = Uuid.Uuid('dfc93fc9-f661-4fab-979b-d14e168c93a0')
const request9Id = Uuid.Uuid('f8d3deca-594e-4902-a831-53add29edfcc')
const request10Id = Uuid.Uuid('c2e1f0a3-8b7d-4c6e-9f5a-1b2c3d4e5f60')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId2 = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })
const preprintId3 = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId4 = new Preprints.AdvancePreprintId({ value: Doi.Doi('10.31124/12345') })

const now = Temporal.Now.instant()

const request1Started1 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  preprintId: preprintId1,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request1Id,
})
const request1Started2 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ minutes: 20 }),
  preprintId: preprintId2,
  requesterId: OrcidId.OrcidId('0000-0002-6109-0367'),
  reviewRequestId: request1Id,
})
const request1Published1 = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'preprint-withdrawn-from-preprint-server',
})
const request1Published2 = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
})
const request1Categorized = new Events.ReviewRequestWasCategorized({
  language: 'es',
  topics: ['13741', '12422'],
  reviewRequestId: request1Id,
})
const request2Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 72 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(requester3),
  reviewRequestId: request2Id,
})
const request2Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ minutes: 1 }),
  reviewRequestId: request2Id,
})
const request3Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId3,
  requester: Option.some(requester4),
  reviewRequestId: request3Id,
})
const request3Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 3 }),
  reviewRequestId: request3Id,
})
const request4Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(requester1),
  reviewRequestId: request4Id,
})
const request4Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 4 }),
  reviewRequestId: request4Id,
})
const request5Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(requester1),
  reviewRequestId: request5Id,
})
const request5Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 5 }),
  reviewRequestId: request5Id,
})
const request6Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId2,
  requester: Option.some(requester2),
  reviewRequestId: request6Id,
})
const request6Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 6 }),
  reviewRequestId: request6Id,
})
const request7Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId3,
  requester: Option.some(requester3),
  reviewRequestId: request7Id,
})
const request7Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 7 }),
  reviewRequestId: request7Id,
})
const request8Imported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 8 }),
  preprintId: preprintId1,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId: request8Id,
})
const request9Imported = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId2,
  requester: Option.some(requester1),
  reviewRequestId: request9Id,
})
const request10Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: preprintId4.value,
  requester: Option.some(requester1),
  reviewRequestId: request10Id,
})
const request10RecognizedAsAPreprint = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request10Id,
  subject: { type: 'preprint', id: preprintId4 },
})
const request10RecognizedAsADataset = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request10Id,
  subject: { type: 'dataset', id: new Datasets.ZenodoDatasetId({ value: Doi.Doi('10.5281/zenodo.12345') }) },
})
const request10Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request10Id,
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { preprintId: preprintId1 }, [], false],
  ['no received events', { preprintId: preprintId1 }, [request1Published1, request1Categorized], false],
  ['no accepted events', { preprintId: preprintId1 }, [request1Started1, request1Categorized], false],
  [
    'has not been accepted',
    { preprintId: preprintId1 },
    [request1Started1, request1Published1, request1Started2, request1Published2],
    false,
  ],
  [
    'has been accepted',
    { preprintId: preprintId2 },
    [request1Started1, request1Published1, request1Started2, request1Published2],
    true,
  ],
  ['with an indeterminate preprint ID', { preprintId: preprintId1 }, [request3Received, request3Accepted], true],
  [
    'recognized and accepted',
    { preprintId: preprintId4 },
    [request10Received, request10RecognizedAsAPreprint, request10Accepted],
    true,
  ],
  [
    'recognized but not accepted',
    { preprintId: preprintId4 },
    [request10Received, request10RecognizedAsAPreprint],
    false,
  ],
  [
    'recognized as a dataset and accepted',
    { preprintId: preprintId4 },
    [request10Received, request10RecognizedAsADataset, request10Accepted],
    false,
  ],
  ['has been withdrawn', { preprintId: preprintId1 }, [request1Started1, request1Published1, request1Withdrawn], false],
  ['has been imported from a PREreviewer', { preprintId: preprintId1 }, [request8Imported], true],
  ['has been imported from a preprint server', { preprintId: preprintId2 }, [request9Imported], true],
  [
    'others have been accepted',
    { preprintId: preprintId4 },
    [request1Started1, request1Published1, request1Started2, request1Published2, request8Imported, request9Imported],
    false,
  ],
  [
    'accepted multiple times',
    { preprintId: preprintId1 },
    [
      request1Started1,
      request1Started2,
      request1Published1,
      request1Published2,
      request2Received,
      request2Accepted,
      request3Received,
      request3Accepted,
      request4Received,
      request4Accepted,
      request5Received,
      request5Accepted,
      request6Received,
      request6Accepted,
      request7Received,
      request7Accepted,
      request8Imported,
      request9Imported,
    ],
    true,
  ],
])('%s', (_name, input, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.DoesAPreprintHaveAReviewRequest

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
