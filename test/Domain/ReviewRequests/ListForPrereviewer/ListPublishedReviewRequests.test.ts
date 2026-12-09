import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/ListForPrereviewer/ListPublishedReviewRequests.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const request3Id = Uuid.Uuid('33389df7-6e3d-4507-a59e-3215d82e2375')
const request4Id = Uuid.Uuid('452eb59b-5f3a-45b1-9822-40e86d27ef3f')
const request5Id = Uuid.Uuid('94cb8a68-a61f-49d7-b8cb-90c75787a3bc')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId2 = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })
const datasetId1 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })

const now = Temporal.Now.instant()

const request1Started = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 5 }),
  preprintId: preprintId1,
  requesterId,
  reviewRequestId: request1Id,
})
const request1Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 4 }),
  reviewRequestId: request1Id,
})
const request1Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: ['13741', '12422'],
  reviewRequestId: request1Id,
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'requester-changed-their-mind',
})
const request2Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 3 }),
  datasetId: datasetId1,
  requesterId,
  reviewRequestId: request2Id,
})
const request2Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request2Id,
})
const request3Imported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: preprintId2,
  requester: { orcidId: requesterId, persona: 'public' },
  reviewRequestId: request3Id,
})
const request4Started = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 1 }),
  preprintId: preprintId2,
  requesterId,
  reviewRequestId: request4Id,
})
const request5Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 3 }),
  datasetId: datasetId1,
  requesterId: otherRequesterId,
  reviewRequestId: request5Id,
})
const request5Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request5Id,
})
const receivedFromAPreprintServer = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: now.subtract({ hours: 100 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: Uuid.Uuid('46a5b91d-2719-4a76-b894-49f669f9cc14'),
})

test.each<[string, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', [], []],
  ['started but not published', [request4Started], []],
  [
    'published for a preprint',
    [request1Started, request1Published, request1Categorized],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request1Id,
        published: request1Published.publishedAt,
        topics: request1Categorized.topics,
        preprintId: preprintId1,
      }),
    ],
  ],
  [
    'published for a dataset',
    [request2Started, request2Published],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request2Id,
        published: request2Published.publishedAt,
        topics: [],
        datasetId: datasetId1,
      }),
    ],
  ],
  [
    'imported',
    [request3Imported],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request3Id,
        published: request3Imported.publishedAt,
        topics: [],
        preprintId: preprintId2,
      }),
    ],
  ],
  ['withdrawn', [request1Started, request1Published, request1Withdrawn], []],
  ['by someone else', [request5Started, request5Published, receivedFromAPreprintServer], []],
  [
    'most recent first',
    [request3Imported, request1Started, request1Published, request2Started, request2Published, request4Started],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request2Id,
        published: request2Published.publishedAt,
        topics: [],
        datasetId: datasetId1,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request1Id,
        published: request1Published.publishedAt,
        topics: [],
        preprintId: preprintId1,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request3Id,
        published: request3Imported.publishedAt,
        topics: [],
        preprintId: preprintId2,
      }),
    ],
  ],
])('%s', (_name, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListPublishedReviewRequests

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, { requesterId })

  expect(actual).toStrictEqual(Result.succeed(expected))
})
