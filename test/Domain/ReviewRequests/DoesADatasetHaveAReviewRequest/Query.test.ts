import { Temporal } from '@js-temporal/polyfill'
import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/DoesADatasetHaveAReviewRequest/Query.ts'
import { Doi, Name, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')

const datasetId1 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const datasetId2 = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.9ghx3ffhb') })

const now = Temporal.Now.instant()

const request1Received = new Events.ReviewRequestForADatasetWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  datasetId: datasetId1,
  requester: Option.some({ name: Name.Name('Josiah Carberry') }),
  reviewRequestId: request1Id,
})
const request1Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})
const request1Rejected = new Events.ReviewRequestWasRejected({
  rejectedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
  reason: 'unknown-preprint',
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'mistakenly-requested',
})
const request2Received = new Events.ReviewRequestForADatasetWasReceived({
  receivedAt: now.subtract({ hours: 3 }),
  receivedFrom: new URL('http://example.com'),
  datasetId: datasetId2,
  requester: Option.some({ name: Name.Name('Jean-Baptiste Botul') }),
  reviewRequestId: request2Id,
})
const request2Accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 2 }),
  reviewRequestId: request2Id,
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { datasetId: datasetId1 }, [], false],
  ['received but not accepted', { datasetId: datasetId1 }, [request1Received], false],
  ['received and accepted', { datasetId: datasetId1 }, [request1Received, request1Accepted], true],
  ['received and rejected', { datasetId: datasetId1 }, [request1Received, request1Rejected], false],
  [
    'accepted then withdrawn',
    { datasetId: datasetId1 },
    [request1Received, request1Accepted, request1Withdrawn],
    false,
  ],
  ['accepted for another dataset', { datasetId: datasetId1 }, [request2Received, request2Accepted], false],
  [
    'accepted for this and another dataset',
    { datasetId: datasetId2 },
    [request1Received, request1Accepted, request2Received, request2Accepted],
    true,
  ],
  [
    'withdrawn for this dataset but accepted for another',
    { datasetId: datasetId1 },
    [request1Received, request1Accepted, request2Received, request2Accepted, request1Withdrawn],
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
