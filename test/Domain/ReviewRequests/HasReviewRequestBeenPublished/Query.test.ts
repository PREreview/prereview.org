import { Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/HasReviewRequestBeenPublished/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const otherReviewRequestId = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')

const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const datasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })

const now = Temporal.Now.instant()

const startedForAPreprint = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  preprintId,
  requesterId,
  reviewRequestId,
})
const startedForADataset = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId,
  requesterId,
  reviewRequestId,
})
const published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId,
})
const imported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId,
  reviewRequestId,
  requester: { orcidId: requesterId, persona: 'public' },
})
const withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId,
  reason: 'requester-changed-their-mind',
})
const otherStarted = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId,
  requesterId,
  reviewRequestId: otherReviewRequestId,
})

const input = { reviewRequestId, requesterId } satisfies _.Input

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  ['another review request', input, [otherStarted], Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  [
    'someone else’s review request',
    { reviewRequestId, requesterId: otherRequesterId },
    [startedForAPreprint, published],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'someone else’s imported review request',
    { reviewRequestId, requesterId: otherRequesterId },
    [imported],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  ['started for a preprint', input, [startedForAPreprint], Result.succeed(false)],
  ['started for a dataset', input, [startedForADataset], Result.succeed(false)],
  ['published for a preprint', input, [startedForAPreprint, published], Result.succeed(true)],
  ['published for a dataset', input, [startedForADataset, published], Result.succeed(true)],
  ['imported', input, [imported], Result.succeed(true)],
  [
    'withdrawn',
    input,
    [startedForAPreprint, published, withdrawn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
])('%s', (_name, input, events, expected) => {
  const actual = _.Query.query(events, input)

  expect(actual).toStrictEqual(expected)
})
