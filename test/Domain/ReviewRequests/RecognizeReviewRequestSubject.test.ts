import { Temporal } from '@js-temporal/polyfill'
import { Option, Result } from 'effect'
import * as Datasets from '../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../src/Domain/ReviewRequests/RecognizeReviewRequestSubject.ts'
import * as ReviewRequests from '../../../src/Domain/ReviewRequests/index.ts'
import { Doi, Name, Uuid } from '../../../src/types/index.ts'
import { expect, test } from '../../vitest.ts'

const requester = { name: Name.Name('Josiah Carberry') }

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })

const datasetId = new Datasets.ZenodoDatasetId({ value: Doi.Doi('10.5281/zenodo.1234567') })

const now = Temporal.Now.instant()

const received = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId.value,
  requester: Option.some(requester),
  reviewRequestId: request1Id,
})

const receivedForAPreprint = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId,
  requester: Option.some(requester),
  reviewRequestId: request1Id,
})

const receivedForADataset = new Events.ReviewRequestForADatasetWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  datasetId,
  requester: Option.some(requester),
  reviewRequestId: request1Id,
})

const otherReceived = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: datasetId.value,
  requester: Option.some(requester),
  reviewRequestId: request2Id,
})

const recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request1Id,
  subject: { type: 'dataset', id: datasetId },
})

const otherRecognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request2Id,
  subject: { type: 'dataset', id: datasetId },
})

const accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})

const rejected = new Events.ReviewRequestWasRejected({
  rejectedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
  reason: 'unknown-work',
})

const withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'mistakenly-requested',
})

const input = {
  reviewRequestId: request1Id,
  subject: { type: 'dataset', id: datasetId },
} satisfies _.Input

const equalInput = {
  reviewRequestId: request1Id,
  subject: { type: 'dataset', id: new Datasets.ZenodoDatasetId({ value: datasetId.value }) },
} satisfies _.Input

const otherInput = {
  reviewRequestId: request1Id,
  subject: { type: 'preprint', id: preprintId },
} satisfies _.Input

test.each<[string, ReadonlyArray<Events.Event>, _.Input, Result.Result<Option.Option<Events.Event>, _.Error>]>([
  ['no events', [], input, Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  ['another review request', [otherReceived], input, Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  ['received for the preprint', [receivedForAPreprint], otherInput, Result.succeed(Option.none())],
  [
    'received for a preprint',
    [receivedForAPreprint],
    input,
    Result.fail(new ReviewRequests.ReviewRequestSubjectHasAlreadyBeenRecognized({})),
  ],
  ['received for the dataset', [receivedForADataset], input, Result.succeed(Option.none())],
  [
    'received for a dataset',
    [receivedForADataset],
    otherInput,
    Result.fail(new ReviewRequests.ReviewRequestSubjectHasAlreadyBeenRecognized({})),
  ],
  [
    'received for a preprint and withdrawn',
    [receivedForAPreprint, withdrawn],
    input,
    Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({})),
  ],
  ['received', [received], input, Result.succeed(Option.some(recognized))],
  [
    'another review request recognized',
    [received, otherReceived, otherRecognized],
    input,
    Result.succeed(Option.some(recognized)),
  ],
  ['already recognized', [received, recognized], input, Result.succeed(Option.none())],
  ['already recognized with an equal subject', [received, recognized], equalInput, Result.succeed(Option.none())],
  [
    'already recognized differently',
    [received, recognized],
    otherInput,
    Result.fail(new ReviewRequests.ReviewRequestSubjectHasAlreadyBeenRecognized({})),
  ],
  ['already accepted', [received, recognized, accepted], input, Result.succeed(Option.none())],
  ['rejected', [received, rejected], input, Result.fail(new ReviewRequests.ReviewRequestHasBeenRejected({}))],
  ['withdrawn', [received, withdrawn], input, Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({}))],
  [
    'withdrawn after being recognized',
    [received, recognized, withdrawn],
    input,
    Result.fail(new ReviewRequests.ReviewRequestHasBeenWithdrawn({})),
  ],
])('%s', (_name, events, input, expected) => {
  const { foldState, decide } = _.RecognizeReviewRequestSubject

  const state = foldState(events, input)

  const actual = decide(state, input)

  expect(actual).toStrictEqual(expected)
})
