import { Schema } from 'effect'
import { Zenodo } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/WithdrawRecordForPreprintReview/DraftForWithdrawnPreprintReview.ts'
import draftInACommunitySample from '../../../ExternalApis/Zenodo/Samples/draft-in-a-community.json' with { type: 'json' }
import draftSample from '../../../ExternalApis/Zenodo/Samples/draft.json' with { type: 'json' }
import { expect, test } from '../../../vitest.ts'

const draft = Schema.decodeUnknownSync(Zenodo.Draft)(draftSample)
const draftInACommunity = Schema.decodeUnknownSync(Zenodo.Draft)(draftInACommunitySample)

test.each([
  ['public', draft],
  ['already restricted', { ...draft, access: { ...draft.access, files: 'restricted' as const } }],
  ['in a community', draftInACommunity],
  [
    'with subjects',
    {
      ...draft,
      custom_fields: {
        'legacy:subjects': [
          { term: 'Science Education and Pedagogy', identifier: 'https://openalex.org/T10072', scheme: 'url' },
        ],
      },
    },
  ],
])('%s', (_name, draft) => {
  const actual = _.DraftForWithdrawnPreprintReview(draft)

  expect(actual).toStrictEqual({
    ...draft,
    access: { ...draft.access, files: 'restricted' },
    metadata: {
      resource_type: draft.metadata.resource_type,
      creators: [{ person_or_org: { type: 'personal', family_name: 'Anonymous' } }],
      title: 'Withdrawn PREreview',
      description: '<p>This PREreview has been withdrawn.</p>',
      publisher: 'Zenodo',
      publication_date: draft.metadata.publication_date,
    },
    custom_fields: {},
  })
})
