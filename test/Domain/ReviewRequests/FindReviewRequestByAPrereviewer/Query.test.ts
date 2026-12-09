import { Array, Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/FindReviewRequestByAPrereviewer/Query.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId = OrcidId.OrcidId('0000-0002-1825-0097')
const otherRequesterId = OrcidId.OrcidId('0000-0002-6109-0367')

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')
const request2Id = Uuid.Uuid('7bb629bd-9616-4e0f-bab7-f2ab07b95340')
const request3Id = Uuid.Uuid('33389df7-6e3d-4507-a59e-3215d82e2375')
const request4Id = Uuid.Uuid('452eb59b-5f3a-45b1-9822-40e86d27ef3f')

const datasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') })
const otherDatasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.9ghx3ffhb') })
const preprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const indeterminatePreprintId = new Preprints.BiorxivOrMedrxivPreprintId({ value: Doi.Doi('10.1101/12345') })
const otherPreprintId = new Preprints.MedrxivPreprintId({ value: Doi.Doi('10.1101/67890') })

const now = Temporal.Now.instant()

const request1Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId,
  requesterId,
  reviewRequestId: request1Id,
})
const request1Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})
const request1Withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'requester-changed-their-mind',
})
const request2Started = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  datasetId: otherDatasetId,
  requesterId,
  reviewRequestId: request2Id,
})
const request3Started = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  preprintId,
  requesterId,
  reviewRequestId: request3Id,
})
const request3Published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request3Id,
})
const request4Imported = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: otherPreprintId,
  requester: { orcidId: requesterId, persona: 'public' },
  reviewRequestId: request4Id,
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { requesterId, subject: datasetId }, [], Option.none()],
  [
    'started for a dataset',
    { requesterId, subject: datasetId },
    [request1Started],
    Option.some({ _tag: 'ReviewRequestPendingPublication', id: request1Id }),
  ],
  [
    'published for a dataset',
    { requesterId, subject: datasetId },
    [request1Started, request1Published],
    Option.some({ _tag: 'PublishedReviewRequest', id: request1Id }),
  ],
  [
    'withdrawn',
    { requesterId, subject: datasetId },
    [request1Started, request1Published, request1Withdrawn],
    Option.none(),
  ],
  ['for another dataset', { requesterId, subject: datasetId }, [request2Started], Option.none()],
  ['by someone else', { requesterId: otherRequesterId, subject: datasetId }, [request1Started], Option.none()],
  [
    'started for a preprint',
    { requesterId, subject: preprintId },
    [request3Started],
    Option.some({ _tag: 'ReviewRequestPendingPublication', id: request3Id }),
  ],
  [
    'published for a preprint',
    { requesterId, subject: preprintId },
    [request3Started, request3Published],
    Option.some({ _tag: 'PublishedReviewRequest', id: request3Id }),
  ],
  [
    'with an equivalent preprint ID',
    { requesterId, subject: indeterminatePreprintId },
    [request3Started],
    Option.some({ _tag: 'ReviewRequestPendingPublication', id: request3Id }),
  ],
  [
    'imported',
    { requesterId, subject: otherPreprintId },
    [request4Imported],
    Option.some({ _tag: 'PublishedReviewRequest', id: request4Id }),
  ],
  ['for a preprint, not a dataset', { requesterId, subject: preprintId }, [request1Started], Option.none()],
])('%s', (_name, input, events, expected) => {
  const { initialState, updateStateWithEvents, query } = _.Query

  const state = Array.match(events, {
    onNonEmpty: events => updateStateWithEvents(initialState, events),
    onEmpty: () => initialState,
  })

  const actual = query(state, input)

  expect(actual).toStrictEqual(Result.succeed(expected))
})
