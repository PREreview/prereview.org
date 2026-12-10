import { Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/DoesAReviewRequestNeedADecisionOnReviewNotifications/Query.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const reviewRequestId = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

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
const optedIn = new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: requesterId,
  optedInAt: now.subtract({ minutes: 20 }),
})
const optedOut = new Events.PrereviewerOptedOutOfNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: requesterId,
  optedOutAt: now.subtract({ minutes: 20 }),
})
const someoneElseOptedIn = new Events.PrereviewerOptedInToNotificationsForReviewsPublishedInResponseToTheirRequests({
  orcidId: otherRequesterId,
  optedInAt: now.subtract({ minutes: 20 }),
})
const published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ minutes: 10 }),
  reviewRequestId,
})
const withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 5 }),
  reviewRequestId,
  reason: 'requester-changed-their-mind',
})

const input = { reviewRequestId, requesterId } satisfies _.Input

test.each<[string, _.Input, ReadonlyArray<Events.Event>, _.Result]>([
  ['no events', input, [], Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  [
    'someone else’s review request',
    { reviewRequestId, requesterId: otherRequesterId },
    [startedForAPreprint, someoneElseOptedIn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'withdrawn',
    input,
    [startedForAPreprint, published, withdrawn],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'published',
    input,
    [startedForAPreprint, optedIn, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})),
  ],
  [
    'no decision for a preprint',
    input,
    [startedForAPreprint],
    Result.succeed({ subjectType: 'preprint', needsADecision: true }),
  ],
  [
    'no decision for a dataset',
    input,
    [startedForADataset],
    Result.succeed({ subjectType: 'dataset', needsADecision: true }),
  ],
  [
    'someone else’s decision',
    input,
    [startedForAPreprint, someoneElseOptedIn],
    Result.succeed({ subjectType: 'preprint', needsADecision: true }),
  ],
  [
    'opted in',
    input,
    [startedForAPreprint, optedIn],
    Result.succeed({ subjectType: 'preprint', needsADecision: false }),
  ],
  [
    'opted out',
    input,
    [startedForADataset, optedOut],
    Result.succeed({ subjectType: 'dataset', needsADecision: false }),
  ],
  [
    'opted in before starting',
    input,
    [optedIn, startedForAPreprint],
    Result.succeed({ subjectType: 'preprint', needsADecision: false }),
  ],
])('%s', (_name, input, events, expected) => {
  const actual = _.Query.query(events, input)

  expect(actual).toStrictEqual(expected)
})
