import { Option, Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Commands/PublishReviewRequest.ts'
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

const started = new Events.ReviewRequestForAPreprintWasStarted({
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

const persona1 = new Events.PersonaForAReviewRequestWasChosen({
  persona: 'pseudonym',
  reviewRequestId: commandRequestId,
})

const persona2 = new Events.PersonaForAReviewRequestWasChosen({
  persona: 'public',
  reviewRequestId: commandRequestId,
})

const persona3 = new Events.PersonaForAReviewRequestWasChosen({
  persona: 'pseudonym',
  reviewRequestId: requestId1,
})

const published1 = new Events.ReviewRequestWasPublished({
  publishedAt: now,
  reviewRequestId: commandRequestId,
})

const published2 = new Events.ReviewRequestWasPublished({
  publishedAt: now,
  reviewRequestId: requestId1,
})

const importedByPrereviewer = new Events.ReviewRequestByAPrereviewerWasImported({
  publishedAt: now.subtract({ hours: 200 }),
  preprintId: preprintId1,
  requester: {
    orcidId: commandRequester,
    persona: 'public',
  },
  reviewRequestId: requestId1,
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

const input = {
  publishedAt: now,
  reviewRequestId: commandRequestId,
} satisfies _.Input

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['no events', []],
  ['was received', [received]],
  ['imported by a PREreviewer', [importedByPrereviewer]],
  ['imported from a preprint server', [importedFromPreprintServer]],
])('review request has never been started (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.PublishReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.UnknownReviewRequest({})))
  })
})

describe.each<[string, ReadonlyArray<Events.Event>, ReviewRequests.ReviewRequestNotReadyToBePublished['missing']]>([
  ['missing a persona', [started], ['PersonaForAReviewRequestWasChosen']],
  ['missing a persona for a dataset', [startedForADataset], ['PersonaForAReviewRequestWasChosen']],
  ["another request's persona", [started, persona3], ['PersonaForAReviewRequestWasChosen']],
])('not ready to be published (%s)', (_case, events, expectedMissing) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.PublishReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.fail(new ReviewRequests.ReviewRequestNotReadyToBePublished({ missing: expectedMissing })),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['one choice', [started, persona1]],
  ['for a dataset', [startedForADataset, persona1]],
  ['multiple choices', [started, persona1, persona2]],
  ['another request already published', [started, persona1, published2]],
])('is ready to be published (%s)', (_case, events) => {
  it('published the request', () => {
    const { foldState, decide } = _.PublishReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(
      Result.succeed(
        Option.some(
          new Events.ReviewRequestWasPublished({
            publishedAt: input.publishedAt,
            reviewRequestId: input.reviewRequestId,
          }),
        ),
      ),
    )
  })
})

describe.each<[string, ReadonlyArray<Events.Event>]>([
  ['already published', [started, persona1, published1]],
  ['already published for a dataset', [startedForADataset, persona1, published1]],
  ['missing a persona', [started, published1]],
])('has been published (%s)', (_case, events) => {
  it('rejects the command with an error', () => {
    const { foldState, decide } = _.PublishReviewRequest

    const state = foldState(events, input)

    const actual = decide(state, input)

    expect(actual).toStrictEqual(Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})))
  })
})
