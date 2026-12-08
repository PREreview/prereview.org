import { Temporal } from '@js-temporal/polyfill'
import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/WithdrawReviewRequest.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import { Doi, Name, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { describe, expect, it } from '../../../vitest.ts'

const requester1 = { name: Name.Name('Josiah Carberry') }

const requester2 = { orcidId: OrcidId.OrcidId('0000-0002-1825-0097'), persona: 'public' as const }

const request1Id = Uuid.Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })

const now = Temporal.Now.instant()

const started = new Events.ReviewRequestForAPreprintWasStarted({
  startedAt: now.subtract({ hours: 2 }),
  preprintId: preprintId1,
  requesterId: OrcidId.OrcidId('0000-0002-1825-0097'),
  reviewRequestId: request1Id,
})

const published = new Events.ReviewRequestWasPublished({
  publishedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})

const received = new Events.ReviewRequestForAPreprintWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(requester1),
  reviewRequestId: request1Id,
})

const receivedForADataset = new Events.ReviewRequestForADatasetWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  requester: Option.some(requester1),
  reviewRequestId: request1Id,
})

const receivedWithoutAKnownSubject = new Events.ReviewRequestWasReceived({
  receivedAt: now.subtract({ hours: 2 }),
  receivedFrom: new URL('http://example.com'),
  subject: Doi.Doi('10.5281/zenodo.1234567'),
  requester: Option.some(requester1),
  reviewRequestId: request1Id,
})

const recognized = new Events.ReviewRequestSubjectWasRecognized({
  reviewRequestId: request1Id,
  subject: { type: 'dataset', id: new Datasets.ZenodoDatasetId({ value: Doi.Doi('10.5281/zenodo.1234567') }) },
})

const accepted = new Events.ReviewRequestWasAccepted({
  acceptedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
})

const rejected = new Events.ReviewRequestWasRejected({
  rejectedAt: now.subtract({ hours: 1 }),
  reviewRequestId: request1Id,
  reason: 'unknown-preprint',
})

const importedPrereviewer = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 8 }),
  preprintId: preprintId1,
  requester: requester2,
  reviewRequestId: request1Id,
})

const importedPreprintServer = new Events.ReviewRequestFromAPreprintServerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  receivedFrom: new URL('http://example.com'),
  preprintId: preprintId1,
  requester: Option.some(requester1),
  reviewRequestId: request1Id,
})

const withdrawn = new Events.ReviewRequestWasWithdrawn({
  withdrawnAt: now.subtract({ minutes: 10 }),
  reviewRequestId: request1Id,
  reason: 'preprint-withdrawn-from-preprint-server',
})

const input = {
  withdrawnAt: Temporal.Now.instant(),
  reviewRequestId: request1Id,
  reason: 'preprint-withdrawn-from-preprint-server',
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['started but not published', [started]],
])('review request has not been published (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.WithdrawReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [received]],
  ['received for a dataset', [receivedForADataset]],
  ['received without a known subject', [receivedWithoutAKnownSubject]],
  ['received and subject recognized', [receivedWithoutAKnownSubject, recognized]],
])('review request has not been accepted (%s)', (_case, events) => {
  it('withdraws the review request', () => {
    const { foldState, decide } = _.WithdrawReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasWithdrawn({
            withdrawnAt: input.withdrawnAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['received for a preprint', [received, rejected]],
  ['received for a dataset', [receivedForADataset, rejected]],
  ['received without a known subject', [receivedWithoutAKnownSubject, rejected]],
])('review request has been rejected (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.WithdrawReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenRejected({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['started and published', [started, published]],
  ['received and accepted', [accepted, received]],
  ['received for a dataset and accepted', [accepted, receivedForADataset]],
  ['received, subject recognized and accepted', [receivedWithoutAKnownSubject, recognized, accepted]],
  ['imported from a PREreviewer', [importedPrereviewer]],
  ['imported from a preprint server', [importedPreprintServer]],
])('review request has been published (%s)', (_case, events) => {
  it('withdraws the review request', () => {
    const { foldState, decide } = _.WithdrawReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasWithdrawn({
            withdrawnAt: input.withdrawnAt,
            reviewRequestId: input.reviewRequestId,
            reason: input.reason,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['started and published', [started, published, withdrawn]],
  ['received and accepted', [accepted, received, withdrawn]],
  ['received, subject recognized and accepted', [receivedWithoutAKnownSubject, recognized, accepted, withdrawn]],
  ['imported from a PREreviewer', [importedPrereviewer, withdrawn]],
  ['imported from a preprint server', [importedPreprintServer, withdrawn]],
])('review request has been withdrawn (%s)', (_case, events) => {
  it('does nothing', () => {
    const { foldState, decide } = _.WithdrawReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.succeed(Option.none()))
  })
})
