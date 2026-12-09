import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/StartReviewRequest.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const commandRequester = OrcidId.OrcidId('0000-0002-6109-0367')

const requester1 = OrcidId.OrcidId('0000-0002-1825-0097')

const importedRequester1 = { name: Name.Name('Josiah Carberry') }

const commandRequestId = Uuid.Uuid('18174280-bb72-405b-8ff9-57e788a7a3eb')

const requestId1 = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })

const commandPreprintId = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/1234567') })

const now = Temporal.Now.instant()

const started1 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now,
  preprintId: preprintId1,
  reviewRequestId: requestId1,
  requesterId: commandRequester,
})

const started2 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now,
  preprintId: commandPreprintId,
  reviewRequestId: requestId1,
  requesterId: requester1,
})

const started3 = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now,
  preprintId: commandPreprintId,
  reviewRequestId: commandRequestId,
  requesterId: requester1,
})

const startedForADataset = new Events.ReviewRequestForADatasetWasStarted({
  startedAt: now,
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  reviewRequestId: commandRequestId,
  requesterId: requester1,
})

const importedByPrereviewer1 = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: preprintId1,
  requester: {
    orcidId: commandRequester,
    persona: 'public',
  },
  reviewRequestId: requestId1,
})

const importedByPrereviewer2 = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: commandPreprintId,
  requester: {
    orcidId: requester1,
    persona: 'public',
  },
  reviewRequestId: requestId1,
})

const importedByPrereviewer3 = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: commandPreprintId,
  requester: {
    orcidId: requester1,
    persona: 'public',
  },
  reviewRequestId: commandRequestId,
})

const importedFromPreprintServer = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(importedRequester1),
  reviewRequestId: commandRequestId,
})

const received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(importedRequester1),
  reviewRequestId: commandRequestId,
})

const receivedWithoutAKnownSubject = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: Doi.Doi('10.5281/zenodo.1234567'),
  requester: Option.some(importedRequester1),
  reviewRequestId: commandRequestId,
})

const input = {
  startedAt: now,
  subject: commandPreprintId,
  reviewRequestId: commandRequestId,
  requesterId: commandRequester,
} satisfies _.Input

const commandDatasetId = new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.9ghx3ffhb') })

const inputForADataset = {
  startedAt: now,
  subject: commandDatasetId,
  reviewRequestId: commandRequestId,
  requesterId: commandRequester,
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['same requester different preprint ID', [started1]],
  ['different requester same preprint ID', [started2]],
  ['same requester different preprint ID (imported)', [importedByPrereviewer1]],
  ['different requester same preprint ID (imported)', [importedByPrereviewer2]],
])('review request has never been started (%s)', (_case, events) => {
  it('starts the review request', () => {
    const { foldState, decide } = _.StartReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestForAPreprintWasStarted({
            startedAt: now,
            preprintId: commandPreprintId,
            reviewRequestId: commandRequestId,
            requesterId: commandRequester,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['same requester different preprint ID', [started1]],
])('review request for a dataset has never been started (%s)', (_case, events) => {
  it('starts the review request', () => {
    const { foldState, decide } = _.StartReviewRequest

    const state = foldState(events, inputForADataset)

    const actual = decide(state, inputForADataset)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestForADatasetWasStarted({
            startedAt: now,
            datasetId: commandDatasetId,
            reviewRequestId: commandRequestId,
            requesterId: commandRequester,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['started event with matching id', [started3]],
  ['started for a dataset event with matching id', [startedForADataset]],
  ['received event with matching id', [received]],
  ['received without a known subject event with matching id', [receivedWithoutAKnownSubject]],
  ['imported by prereviewer event with matching id', [importedByPrereviewer3]],
  ['imported from preprint server event with matching id', [importedFromPreprintServer]],
])('review request id already exists (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.StartReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestWasAlreadyStarted({})))
  })
})
