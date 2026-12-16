import { Option, Result } from 'effect'
import { DryadDatasetId } from '../../../../src/Domain/Datasets/index.ts'
import * as Events from '../../../../src/Domain/Events/Events.ts'
import { BiorxivOrMedrxivPreprintId } from '../../../../src/Domain/Preprints/index.ts'
import * as _ from '../../../../src/Domain/Prereviews/GetPrereviewType/Query.ts'
import { PrereviewIsNotFound } from '../../../../src/Domain/Prereviews/index.ts'
import { html } from '../../../../src/html.ts'
import { Doi } from '../../../../src/types/Doi.ts'
import { EmailAddress } from '../../../../src/types/EmailAddress.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Uuid } from '../../../../src/types/Uuid.ts'
import { expect, test } from '../../../vitest.ts'

const importedId = 12345

const preprintReviewId = Uuid('bbb3a8bd-0d50-4bd8-a0e3-7e7c8ca8b4b5')

const datasetReviewId = Uuid('475434b4-3c0d-4b70-a5f4-8af7baf55753')

const otherUuid = Uuid('1d8a3b0c-70a5-4c73-a8b3-e4e2bd4c6a59')

const preprintReviewImported = new Events.PreprintReviewImported({
  authors: [{ _tag: 'PublicPersona', name: Option.none(), orcidId: OrcidId('0000-0002-1825-0097') }],
  otherAuthors: 0,
  doi: Doi('10.5281/zenodo.12345'),
  id: importedId,
  license: 'CC-BY-4.0',
  published: Temporal.Instant.from('2026-11-10T14:25:00Z'),
  preprint: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  live: false,
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  language: 'en',
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
  topics: [],
})

const unpublishedPreprintReviewImported = new Events.UnpublishedPreprintReviewImported({
  preprintReviewId,
  authorId: OrcidId('0000-0002-1825-0097'),
  persona: 'public',
  otherAuthors: [
    {
      invitationId: Uuid('92361b42-ed3c-4b26-9315-dfd8bd4bdc36'),
      contactDetails: Option.some({
        name: Name('Josiah Carberry'),
        emailAddress: EmailAddress('jcarberry@example.com'),
      }),
    },
  ],
  preprintId: new BiorxivOrMedrxivPreprintId({ value: Doi('10.1101/abcde') }),
  license: 'CC-BY-4.0',
  useOfAi: { _tag: 'No' },
  competingInterests: { _tag: 'No' },
  content: { _tag: 'Full', text: html`<p>Hello</p>` },
})

const datasetReviewStarted = new Events.DatasetReviewWasStarted({
  datasetReviewId,
  authorId: OrcidId('0000-0002-1825-0097'),
  datasetId: new DryadDatasetId({ value: Doi('10.5061/dryad.12345') }),
})

const withdrawalImported = new Events.PreprintReviewWithdrawalImported({
  preprintReviewId: 67890,
  withdrawnAt: 'not available from import source',
  reason: { _tag: 'CodeOfConductViolation' },
})

const allEvents = [preprintReviewImported, unpublishedPreprintReviewImported, datasetReviewStarted]

test.each<[string, _.Input, ReadonlyArray<Events.Event>, Result.Result<_.Result, _.Error>]>([
  ['no events for a number', importedId, [], Result.fail(new PrereviewIsNotFound())],
  ['no events for a UUID', preprintReviewId, [], Result.fail(new PrereviewIsNotFound())],
  ['imported preprint review', importedId, allEvents, Result.succeed({ _tag: 'PreprintReview', id: importedId })],
  [
    'preprint review with a UUID',
    preprintReviewId,
    allEvents,
    Result.succeed({ _tag: 'PreprintReview', id: preprintReviewId }),
  ],
  ['dataset review', datasetReviewId, allEvents, Result.succeed({ _tag: 'DatasetReview', id: datasetReviewId })],
  [
    'imported withdrawal without the review',
    67890,
    [withdrawalImported],
    Result.succeed({ _tag: 'PreprintReview', id: 67890 }),
  ],
  ['another number', 67890, allEvents, Result.fail(new PrereviewIsNotFound())],
  ['another UUID', otherUuid, allEvents, Result.fail(new PrereviewIsNotFound())],
])('%s', (_name, input, events, expected) => {
  const { query } = _.Query

  const actual = query(events, input)

  expect(actual).toStrictEqual(expected)
})
