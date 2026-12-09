import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Search/SearchForPublishedReviewRequests.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { getTopicField } from '../../../../src/types/Topic.ts'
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
const request10Id = Uuid.Uuid('0f5c1b3e-7d1a-4c8e-9a2b-3e4f5a6b7c8d')
const request11Id = Uuid.Uuid('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')
const request12Id = Uuid.Uuid('5e6f7a8b-9c0d-4e1f-a2b3-c4d5e6f7a8b9')
const request13Id = Uuid.Uuid('c7d8e9f0-a1b2-4c3d-8e4f-5a6b7c8d9e0f')
const request14Id = Uuid.Uuid('c2e1f0a3-8b7d-4c6e-9f5a-1b2c3d4e5f60')
const request15Id = Uuid.Uuid('d3f2a1b4-9c8e-4d7f-a06b-2c3d4e5f6a71')
const request16Id = Uuid.Uuid('e4a3b2c5-ad9f-4e80-b17c-3d4e5f6a7b82')
const request17Id = Uuid.Uuid('f5b4c3d6-be0a-4f91-82c8-4e5f6a7b8c93')
const request18Id = Uuid.Uuid('06c5d4e7-cf1b-4a02-93d9-5f6a7b8c9da4')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId2 = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })
const preprintId3 = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const preprintId4 = new Preprints.AdvancePreprintId({ value: Doi.Doi('10.31124/12345') })
const preprintId5 = new Preprints.AdvancePreprintId({ value: Doi.Doi('10.31124/67890') })
const preprintId6 = new Preprints.PreprintsorgPreprintId({ value: Doi.Doi('10.20944/12345') })
const preprintId7 = new Preprints.PreprintsorgPreprintId({ value: Doi.Doi('10.20944/67890') })
const preprintId8 = new Preprints.AuthoreaPreprintId({ value: Doi.Doi('10.22541/12345') })
const preprintId9 = new Preprints.AuthoreaPreprintId({ value: Doi.Doi('10.22541/67890') })

const datasetId1 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const datasetId2 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.12345') })
const datasetId3 = new Datasets.ZenodoDatasetId({ value: Doi.Doi('10.5281/zenodo.12345') })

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
const request1Recategorized = new Events.ReviewRequestWasRecategorized({
  language: 'pt',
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
  preprintId: preprintId7,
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
  preprintId: preprintId8,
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
  preprintId: preprintId9,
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
  receivedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId3.value,
  requester: Option.some(requester4),
  reviewRequestId: request13Id,
})
const request13Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request13Id,
  subject: { type: 'dataset', id: datasetId3 },
})
const request13Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 3 }),
  reviewRequestId: request13Id,
})
const request14Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 4 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId2.value,
  requester: Option.some(requester1),
  reviewRequestId: request14Id,
})
const request14Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request14Id,
  subject: { type: 'dataset', id: datasetId2 },
})
const request14Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 3 }),
  reviewRequestId: request14Id,
})
const request14Categorized = new Events.ReviewRequestWasCategorized({
  language: 'en',
  topics: ['10102'],
  reviewRequestId: request14Id,
})
const request15Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 5 }),
  receivedFrom: new URL('http://example.com'),
  subject: preprintId9.value,
  requester: Option.some(requester2),
  reviewRequestId: request15Id,
})
const request15Recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request15Id,
  subject: { type: 'preprint', id: preprintId9 },
})
const request15Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 4 }),
  reviewRequestId: request15Id,
})
const request16Received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 1 }),
  receivedFrom: new URL('http://example.com'),
  subject: preprintId8.value,
  requester: Option.some(requester3),
  reviewRequestId: request16Id,
})
const request17Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 3 }),
  datasetId: datasetId1,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request17Id,
})
const request17Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request17Id,
})
const request18Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 1 }),
  datasetId: datasetId2,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request18Id,
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { page: 1 }, [], Result.fail(new ReviewRequests.NoReviewRequestsFound({}))],
  [
    'no received events',
    { page: 1 },
    [request1Published1, request1Categorized1],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'no accepted events',
    { page: 1 },
    [request1Started1, request1Categorized1],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'only recieved and accepted events',
    { page: 1 },
    [request1Started1, request1Started2, request1Published1, request1Published2],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request1Id,
          published: request1Published2.publishedAt,
          topics: [],
          preprintId: request1Started2.preprintId,
        }),
      ],
    }),
  ],
  [
    'request was withdrawn',
    { page: 1 },
    [request1Started1, request1Published1, request1Withdrawn],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'impossible page',
    { page: 0 },
    [request1Started1, request1Published1, request1Categorized1, request2Accepted],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'multiple requests for same preprint',
    { page: 1 },
    [request1Started1, request1Published1, request2Received, request2Accepted],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request2Id,
          published: request2Accepted.acceptedAt,
          topics: [],
          preprintId: request2Received.preprintId,
        }),
      ],
    }),
  ],
  [
    'datasets',
    { page: 1 },
    [
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
      request11Received,
      request11Recognized,
      request11Accepted,
      request12Received,
      request12Recognized,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.DatasetReviewRequest({
          id: request10Id,
          published: request10Accepted.acceptedAt,
          topics: request10Categorized.topics,
          datasetId: datasetId1,
        }),
      ],
    }),
  ],
  [
    'started for a dataset',
    { page: 1 },
    [request17Started, request17Published, request18Started],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.DatasetReviewRequest({
          id: request17Id,
          published: request17Published.publishedAt,
          topics: [],
          datasetId: datasetId1,
        }),
      ],
    }),
  ],
  [
    'recognized subjects',
    { page: 1 },
    [
      request14Received,
      request14Recognized,
      request14Accepted,
      request14Categorized,
      request15Received,
      request15Recognized,
      request15Accepted,
      request16Received,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.DatasetReviewRequest({
          id: request14Id,
          published: request14Accepted.acceptedAt,
          topics: request14Categorized.topics,
          datasetId: datasetId2,
        }),
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request15Id,
          published: request15Accepted.acceptedAt,
          topics: [],
          preprintId: preprintId9,
        }),
      ],
    }),
  ],
  [
    'DOI registrants match recognized preprints',
    { page: 1, doiRegistrants: ['22541'] },
    [
      request14Received,
      request14Recognized,
      request14Accepted,
      request14Categorized,
      request15Received,
      request15Recognized,
      request15Accepted,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: ['22541'],
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request15Id,
          published: request15Accepted.acceptedAt,
          topics: [],
          preprintId: preprintId9,
        }),
      ],
    }),
  ],
  [
    'preprints and datasets',
    { page: 1 },
    [
      request2Received,
      request2Accepted,
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request2Id,
          published: request2Accepted.acceptedAt,
          topics: [],
          preprintId: request2Received.preprintId,
        }),
        _.ListedReviewRequest.DatasetReviewRequest({
          id: request10Id,
          published: request10Accepted.acceptedAt,
          topics: request10Categorized.topics,
          datasetId: datasetId1,
        }),
      ],
    }),
  ],
  [
    'matches datasets on language and field',
    { page: 1, language: 'en' as const, field: getTopicField('10102') },
    [
      request10Received,
      request10Recognized,
      request10Accepted,
      request10Categorized,
      request13Received,
      request13Recognized,
      request13Accepted,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: 'en',
      field: getTopicField('10102'),
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.DatasetReviewRequest({
          id: request10Id,
          published: request10Accepted.acceptedAt,
          topics: request10Categorized.topics,
          datasetId: datasetId1,
        }),
      ],
    }),
  ],
  [
    'DOI registrants only match preprints',
    { page: 1, doiRegistrants: ['5281'] },
    [request13Received, request13Recognized, request13Accepted],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'more results',
    { page: 1 },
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
      request5Received,
      request5Accepted,
      request5Categorized,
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
    Result.succeed({
      currentPage: 1,
      totalPages: 2,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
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
    }),
  ],
  [
    'second page',
    { page: 2 },
    [
      request1Started1,
      request1Started2,
      request1Published1,
      request1Categorized1,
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
      request7Received,
      request7Accepted,
      request7Categorized,
      request8Imported,
      request8Categorized,
      request9Imported,
      request9Categorized,
    ],
    Result.succeed({
      currentPage: 2,
      totalPages: 2,
      language: undefined,
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request7Id,
          published: request7Accepted.acceptedAt,
          topics: request7Categorized.topics,
          preprintId: request7Received.preprintId,
        }),
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request8Id,
          published: request8Imported.publishedAt,
          topics: request8Categorized.topics,
          preprintId: request8Imported.preprintId,
        }),
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request9Id,
          published: request9Imported.publishedAt,
          topics: request9Categorized.topics,
          preprintId: request9Imported.preprintId,
        }),
      ],
    }),
  ],
  [
    'no matches on language',
    { page: 1, language: 'es' as const },
    [
      request1Started1,
      request1Published1,
      request1Categorized1,
      request1Categorized2,
      request2Received,
      request2Accepted,
    ],
    Result.fail(new ReviewRequests.NoReviewRequestsFound({})),
  ],
  [
    'matches on language',
    { page: 1, language: 'pt' as const },
    [
      request1Started1,
      request1Started2,
      request1Published1,
      request1Categorized1,
      request1Categorized2,
      request1Published2,
      request2Received,
      request2Accepted,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: 'pt',
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request1Id,
          published: request1Published2.publishedAt,
          topics: request1Categorized2.topics,
          preprintId: request1Started2.preprintId,
        }),
      ],
    }),
  ],
  [
    'matches on language that has changed',
    { page: 1, language: 'pt' as const },
    [request1Started1, request1Published1, request1Categorized1, request1Recategorized],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: 'pt',
      field: undefined,
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request1Id,
          published: request1Published1.publishedAt,
          topics: request1Categorized1.topics,
          preprintId: request1Started1.preprintId,
        }),
      ],
    }),
  ],
  [
    'matches on field',
    { page: 1, field: '20' },
    [
      request1Started1,
      request1Started2,
      request1Published1,
      request1Categorized1,
      request1Categorized2,
      request1Published2,
      request2Received,
      request2Accepted,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: '20',
      doiRegistrants: undefined,
      reviewRequests: [
        _.ListedReviewRequest.PreprintReviewRequest({
          id: request1Id,
          published: request1Published2.publishedAt,
          topics: request1Categorized2.topics,
          preprintId: request1Started2.preprintId,
        }),
      ],
    }),
  ],
  [
    'matches on DOI registrant',
    { page: 1, doiRegistrants: ['1101', '20944'] },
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
      request4Categorized,
      request4Accepted,
      request6Received,
      request6Accepted,
      request6Categorized,
    ],
    Result.succeed({
      currentPage: 1,
      totalPages: 1,
      language: undefined,
      field: undefined,
      doiRegistrants: ['1101', '20944'],
      reviewRequests: [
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
          id: request6Id,
          published: request6Accepted.acceptedAt,
          topics: request6Categorized.topics,
          preprintId: request6Received.preprintId,
        }),
      ],
    }),
  ],
])('%s', (_name, input, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.SearchForPublishedReviewRequests

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(expected)
})
