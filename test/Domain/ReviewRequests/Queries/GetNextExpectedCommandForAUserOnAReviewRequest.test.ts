import { Result } from 'effect'
import * as Datasets from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import * as Preprints from '../../../../src/Domain/Preprints/index.ts'
import * as ReviewRequests from '../../../../src/Domain/ReviewRequests/index.ts'
import * as _ from '../../../../src/Domain/ReviewRequests/Queries/GetNextExpectedCommandForAUserOnAReviewRequest.ts'
import { Doi, OrcidId, Uuid } from '../../../../src/types/index.ts'
import { expect, test } from '../../../vitest.ts'

const requesterId1 = OrcidId.OrcidId('0000-0002-1825-0097')

const preprintId1 = new Preprints.BiorxivPreprintId({ value: Doi.Doi('10.1101/12345') })

const reviewRequestId1 = Uuid.Uuid('123e4567-e89b-12d3-a456-426614174000')
const reviewRequestId2 = Uuid.Uuid('e7c61ab4-1080-4b6f-8826-397b094c4fad')

const now = Temporal.Now.instant()

const started = new Events.ReviewRequestForAPreprintWasStarted({
  reviewRequestId: reviewRequestId1,
  requesterId: requesterId1,
  preprintId: preprintId1,
  startedAt: now,
})

const startedForADataset = new Events.ReviewRequestForADatasetWasStarted({
  reviewRequestId: reviewRequestId1,
  requesterId: requesterId1,
  datasetId: new Datasets.DryadDatasetId({ value: Doi.Doi('10.5061/dryad.wstqjq2n3') }),
  startedAt: now,
})

const publicChosen = new Events.PersonaForAReviewRequestWasChosen({
  reviewRequestId: reviewRequestId1,
  persona: 'public',
})

const pseudonymChosen = new Events.PersonaForAReviewRequestWasChosen({
  reviewRequestId: reviewRequestId1,
  persona: 'pseudonym',
})

const published = new Events.ReviewRequestWasPublished({
  reviewRequestId: reviewRequestId1,
  publishedAt: now,
})

const imported = new Events.ReviewRequestByAPrereviewerWasImported({
  reviewRequestId: reviewRequestId1,
  requester: { orcidId: requesterId1, persona: 'public' },
  preprintId: preprintId1,
  publishedAt: now,
})

test.each<[string, _.Input, ReadonlyArray<Events.ReviewRequestEvent>, _.Result]>([
  ['no events', { reviewRequestId: reviewRequestId1 }, [], Result.fail(new ReviewRequests.UnknownReviewRequest({}))],
  [
    'different review request ID',
    { reviewRequestId: reviewRequestId2 },
    [started, imported],
    Result.fail(new ReviewRequests.UnknownReviewRequest({})),
  ],
  [
    'has been imported',
    { reviewRequestId: reviewRequestId1 },
    [imported],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})),
  ],
  ['incomplete without choice', { reviewRequestId: reviewRequestId1 }, [started], Result.succeed('ChoosePersona')],
  [
    'has been published',
    { reviewRequestId: reviewRequestId1 },
    [started, publicChosen, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})),
  ],
  [
    'incomplete with choice',
    { reviewRequestId: reviewRequestId1 },
    [started, publicChosen],
    Result.succeed('PublishReviewRequest'),
  ],
  [
    'incomplete with multiples choice',
    { reviewRequestId: reviewRequestId1 },
    [started, publicChosen, pseudonymChosen],
    Result.succeed('PublishReviewRequest'),
  ],
  [
    'incomplete without choice for a dataset',
    { reviewRequestId: reviewRequestId1 },
    [startedForADataset],
    Result.succeed('ChoosePersona'),
  ],
  [
    'incomplete with choice for a dataset',
    { reviewRequestId: reviewRequestId1 },
    [startedForADataset, publicChosen],
    Result.succeed('PublishReviewRequest'),
  ],
  [
    'has been published for a dataset',
    { reviewRequestId: reviewRequestId1 },
    [startedForADataset, publicChosen, published],
    Result.fail(new ReviewRequests.ReviewRequestHasBeenPublished({})),
  ],
])('%s', (_name, input, events, expected) => {
  const { query } = _.GetNextExpectedCommandForAUserOnAReviewRequest

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
