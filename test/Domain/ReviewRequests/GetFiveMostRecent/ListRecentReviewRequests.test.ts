import { Array, Equal, Match, Option, Order, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/GetFiveMostRecent/ListRecentReviewRequests.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { OrderInstant } from '../../../../src/types/Temporal.ts'
import * as fc from '../../../fc.ts'
import { expect, it, test } from '../../../vitest.ts'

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
const request10Id = Uuid.Uuid('0f5c1b3e-7d1a-4c8e-9a2b-3e4f5a6b7c8d')
const request11Id = Uuid.Uuid('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')
const request12Id = Uuid.Uuid('5e6f7a8b-9c0d-4e1f-a2b3-c4d5e6f7a8b9')
const request13Id = Uuid.Uuid('c2e1f0a3-8b7d-4c6e-9f5a-1b2c3d4e5f60')
const request14Id = Uuid.Uuid('d3f2a1b4-9c8e-4d7f-a06b-2c3d4e5f6a71')
const request15Id = Uuid.Uuid('e4a3b2c5-ad9f-4e80-b17c-3d4e5f6a7b82')
const request16Id = Uuid.Uuid('f5b4c3d6-be0a-4f91-82c8-4e5f6a7b8c93')
const request17Id = Uuid.Uuid('06c5d4e7-cf1b-4a02-93d9-5f6a7b8c9da4')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId2 = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })
const preprintId3 = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId4 = new Preprints.AdvancePreprintId({ value: Doi.Doi('10.31124/12345') })
const preprintId5 = new Preprints.AdvancePreprintId({ value: Doi.Doi('10.31124/67890') })
const preprintId6 = new Preprints.PreprintsorgPreprintId({ value: Doi.Doi('10.20944/12345') })
const preprintId7 = new Preprints.PreprintsorgPreprintId({ value: Doi.Doi('10.20944/67890') })

const datasetId1 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const datasetId2 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.12345') })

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
const request1Published2 = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'preprint-withdrawn-from-preprint-server',
})
const request1Categorized1 = new Events.ReviewRequestWasCategorized({
  language: 'es',
  topics: ['13741', '12422'],
  reviewRequestId: request1Id,
})
const request1Categorized2 = new Events.ReviewRequestWasCategorized({
  language: 'pt',
  topics: ['13499'],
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
const request2Categorized = new Events.ReviewRequestWasCategorized({
  language: 'pt',
  topics: ['14362'],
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
const request3Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
  reviewRequestId: request3Id,
})
const request4Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId4,
  requester: Option.some(requester1),
  reviewRequestId: request4Id,
})
const request4Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 4 }),
  reviewRequestId: request4Id,
})
const request4Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: ['10014'],
  reviewRequestId: request4Id,
})
const request4Recategorized = new Events.ReviewRequestWasRecategorized({
  topics: [],
  reviewRequestId: request4Id,
})
const request5Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId5,
  requester: Option.some(requester1),
  reviewRequestId: request5Id,
})
const request5Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 5 }),
  reviewRequestId: request5Id,
})
const request5Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
  reviewRequestId: request5Id,
})
const request5Recategorized = new Events.ReviewRequestWasRecategorized({
  topics: ['10003'],
  reviewRequestId: request5Id,
})
const request6Received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId6,
  requester: Option.some(requester2),
  reviewRequestId: request6Id,
})
const request6Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 6 }),
  reviewRequestId: request6Id,
})
const request6Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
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
const request7Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
  reviewRequestId: request7Id,
})
const request8Imported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 8 }),
  preprintId: preprintId1,
  requester: { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' },
  reviewRequestId: request8Id,
})
const request8Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
  reviewRequestId: request8Id,
})
const request9Imported = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: now.subtract({ hours: 9 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId2,
  requester: Option.some(requester1),
  reviewRequestId: request9Id,
})
const request9Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: [],
  reviewRequestId: request9Id,
})
const request10Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId1.value,
  requester: Option.some(requester1),
  reviewRequestId: request10Id,
})
const request10Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request10Id,
  subject: { type: 'dataset', id: datasetId1 },
})
const request10Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request10Id,
})
const request10Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: ['10102'],
  reviewRequestId: request10Id,
})
const request11DatasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const request11Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  subject: request11DatasetId.value,
  requester: Option.some(requester2),
  reviewRequestId: request11Id,
})
const request11Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request11Id,
  subject: { type: 'dataset', id: request11DatasetId },
})
const request11Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 8 }),
  reviewRequestId: request11Id,
})
const request12Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId2.value,
  requester: Option.some(requester3),
  reviewRequestId: request12Id,
})
const request12Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request12Id,
  subject: { type: 'dataset', id: datasetId2 },
})
const request13Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 4 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId2.value,
  requester: Option.some(requester1),
  reviewRequestId: request13Id,
})
const request13Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request13Id,
  subject: { type: 'dataset', id: datasetId2 },
})
const request13Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 3 }),
  reviewRequestId: request13Id,
})
const request13Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: ['10102'],
  reviewRequestId: request13Id,
})
const request14Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 5 }),
  receivedFrom: new URL('http://example.com'),
  subject: preprintId7.value,
  requester: Option.some(requester2),
  reviewRequestId: request14Id,
})
const request14Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request14Id,
  subject: { type: 'preprint', id: preprintId7 },
})
const request14Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 4 }),
  reviewRequestId: request14Id,
})
const request15Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  subject: preprintId6.value,
  requester: Option.some(requester3),
  reviewRequestId: request15Id,
})
const request16Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 3 }),
  datasetId: datasetId1,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request16Id,
})
const request16Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request16Id,
})
const request17Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 1 }),
  datasetId: datasetId2,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request17Id,
})

test.each<[string, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', [], []],
  ['no received events', [request1Published1], []],
  ['no accepted events', [request1Started1, request1Categorized1], []],
  ['was withdrawn', [request1Started1, request1Published1, request1Withdrawn], []],
  [
    'imported only',
    [request8Imported, request8Categorized, request9Imported, request9Categorized],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request8Imported.reviewRequestId,
        published: request8Imported.publishedAt,
        topics: request8Categorized.topics,
        preprintId: request8Imported.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request9Imported.reviewRequestId,
        published: request9Imported.publishedAt,
        topics: request9Categorized.topics,
        preprintId: request9Imported.preprintId,
      }),
    ],
  ],
  [
    'multiple requests for same preprint',
    [request1Started1, request1Published1, request1Categorized1, request8Imported, request8Categorized],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request1Id,
        published: request1Published1.publishedAt,
        topics: request1Categorized1.topics,
        preprintId: request1Started1.preprintId,
      }),
    ],
  ],
  [
    'datasets only',
    [
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
      request12Received,
      request12Recognized,
    ],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request10Id,
        published: request10Accepted.acceptedAt,
        topics: request10Categorized.topics,
        datasetId: datasetId1,
      }),
    ],
  ],
  [
    'multiple requests for same dataset',
    [
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
      request11Received,
      request11Recognized,
      request11Accepted,
    ],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request10Id,
        published: request10Accepted.acceptedAt,
        topics: request10Categorized.topics,
        datasetId: datasetId1,
      }),
    ],
  ],
  [
    'started for a dataset',
    [request16Started, request16Published, request17Started],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request16Id,
        published: request16Published.publishedAt,
        topics: [],
        datasetId: datasetId1,
      }),
    ],
  ],
  [
    'recognized subjects',
    [
      request13Received,
      request13Recognized,
      request13Accepted,
      request13Categorized,
      request14Received,
      request14Recognized,
      request14Accepted,
      request15Received,
    ],
    [
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request13Id,
        published: request13Accepted.acceptedAt,
        topics: request13Categorized.topics,
        datasetId: datasetId2,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request14Id,
        published: request14Accepted.acceptedAt,
        topics: [],
        preprintId: preprintId7,
      }),
    ],
  ],
  [
    'preprints and datasets',
    [
      request2Received,
      request2Accepted,
      request2Categorized,
      request3Received,
      request3Accepted,
      request3Categorized,
      request4Received,
      request4Accepted,
      request4Categorized,
      request5Received,
      request5Accepted,
      request5Categorized,
      request6Received,
      request6Accepted,
      request6Categorized,
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
      request11Received,
      request11Recognized,
      request11Accepted,
    ],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request2Id,
        published: request2Accepted.acceptedAt,
        topics: request2Categorized.topics,
        preprintId: request2Received.preprintId,
      }),
      _.ListedReviewRequest.DatasetReviewRequest({
        id: request10Id,
        published: request10Accepted.acceptedAt,
        topics: request10Categorized.topics,
        datasetId: datasetId1,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request4Id,
        published: request4Accepted.acceptedAt,
        topics: request4Categorized.topics,
        preprintId: request4Received.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request5Id,
        published: request5Accepted.acceptedAt,
        topics: request5Categorized.topics,
        preprintId: request5Received.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request6Id,
        published: request6Accepted.acceptedAt,
        topics: request6Categorized.topics,
        preprintId: request6Received.preprintId,
      }),
    ],
  ],
  [
    'more results',
    [
      request1Started1,
      request1Started2,
      request1Published1,
      request1Categorized1,
      request1Categorized2,
      request1Published2,
      request2Received,
      request2Accepted,
      request2Categorized,
      request3Received,
      request3Accepted,
      request3Categorized,
      request4Received,
      request4Accepted,
      request4Categorized,
      request4Recategorized,
      request5Received,
      request5Accepted,
      request5Categorized,
      request5Recategorized,
      request6Received,
      request6Accepted,
      request6Categorized,
      request7Received,
      request7Accepted,
      request7Categorized,
      request8Imported,
      request8Categorized,
      request9Imported,
      request9Categorized,
    ],
    [
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request2Id,
        published: request2Accepted.acceptedAt,
        topics: request2Categorized.topics,
        preprintId: request2Received.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request1Id,
        published: request1Published2.publishedAt,
        topics: request1Categorized2.topics,
        preprintId: request1Started2.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request4Id,
        published: request4Accepted.acceptedAt,
        topics: request4Recategorized.topics!,
        preprintId: request4Received.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request5Id,
        published: request5Accepted.acceptedAt,
        topics: request5Recategorized.topics!,
        preprintId: request5Received.preprintId,
      }),
      _.ListedReviewRequest.PreprintReviewRequest({
        id: request6Id,
        published: request6Accepted.acceptedAt,
        topics: request6Categorized.topics,
        preprintId: request6Received.preprintId,
      }),
    ],
  ],
])('%s', (_name, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.ListRecentReviewRequests

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state)

  expect(actual).toStrictEqual(Result.succeed(expected))
})

type Subject = Events.ReviewRequestSubjectWasRecognized['subject']

// A small pool, so subjects repeat. preprintId1 and preprintId3 are the same preprint.
const subjects: ReadonlyArray<Subject> = [
  { type: 'preprint', id: preprintId1 },
  { type: 'preprint', id: preprintId3 },
  { type: 'preprint', id: preprintId2 },
  { type: 'preprint', id: preprintId4 },
  { type: 'preprint', id: preprintId5 },
  { type: 'preprint', id: preprintId6 },
  { type: 'dataset', id: datasetId1 },
  { type: 'dataset', id: datasetId2 },
]

const isSameSubject = (self: Subject, that: Subject): boolean =>
  Match.value(self).pipe(
    Match.discriminatorsExhaustive('type')({
      preprint: self => that.type === 'preprint' && Preprints.PreprintIdEquivalence(self.id, that.id),
      dataset: self => that.type === 'dataset' && Equal.equals(self.id, that.id),
    }),
  )

it.prop(
  "matches listing each subject's most recent request, five subjects at most",
  [
    // Unique times, so ties can't make the expected order ambiguous
    fc.uniqueArray(fc.record({ id: fc.uuid(), subject: fc.constantFrom(...subjects), acceptedAt: fc.instant() }), {
      selector: request => request.acceptedAt.epochNanoseconds,
      maxLength: 20,
    }),
  ],
  ([requests]) => {
    const events = Array.flatMap(requests, ({ id, subject, acceptedAt }) => [
      new Events.ReviewRequestWasReceived({
        receivedAt: acceptedAt,
        receivedFrom: new URL('http://example.com'),
        subject: subject.id.value,
        requester: Option.none(),
        reviewRequestId: id,
      }),
      new Events.ReviewRequestSubjectWasRecognized({ reviewRequestId: id, subject }),
      new Events.ReviewRequestWasAccepted({ acceptedAt, reviewRequestId: id }),
    ])

    // The expected result: sort everything, keep the first request seen for each subject, then take five
    const mostRecentFirst = Array.sort(
      requests,
      Order.flip(Order.mapInput(OrderInstant, (request: (typeof requests)[number]) => request.acceptedAt)),
    )
    const expected = Array.take(
      Array.reduce(mostRecentFirst, Array.empty<(typeof requests)[number]>(), (kept, request) =>
        Array.some(kept, other => isSameSubject(other.subject, request.subject)) ? kept : [...kept, request],
      ),
      5,
    )

    const { initialState, updateStateWithEvents, query } = _.ListRecentReviewRequests

    const state = Array.match(events, {
      onNonEmpty: events => updateStateWithEvents(initialState, events),
      onEmpty: () => initialState,
    })

    const actual = query(state)

    expect(actual).toStrictEqual(
      Result.succeed(
        Array.map(expected, ({ id, subject, acceptedAt }) =>
          Match.value(subject).pipe(
            Match.discriminatorsExhaustive('type')({
              preprint: ({ id: preprintId }) =>
                _.ListedReviewRequest.PreprintReviewRequest({ id, published: acceptedAt, topics: [], preprintId }),
              dataset: ({ id: datasetId }) =>
                _.ListedReviewRequest.DatasetReviewRequest({ id, published: acceptedAt, topics: [], datasetId }),
            }),
          ),
        ),
      ),
    )
  },
)
