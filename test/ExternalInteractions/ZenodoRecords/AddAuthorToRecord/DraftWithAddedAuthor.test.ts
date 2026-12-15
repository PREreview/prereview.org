import { Option, Schema } from 'effect'
import { PseudonymPersona, PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { Zenodo } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/AddAuthorToRecord/DraftWithAddedAuthor.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Pseudonym } from '../../../../src/types/Pseudonym.ts'
import draftSample from '../../../ExternalApis/Zenodo/Samples/draft.json' with { type: 'json' }
import { expect, test } from '../../../vitest.ts'

const draft = Schema.decodeUnknownSync(Zenodo.Draft)(draftSample)

const publicPersona = new PublicPersona({
  name: Option.some(Name('Josiah Carberry')),
  orcidId: OrcidId('0000-0002-1825-0097'),
})

const pseudonymPersona = new PseudonymPersona({ pseudonym: Pseudonym('Orange Panda') })

const existingAuthor = {
  person_or_org: {
    type: 'personal',
    name: 'Chris Wilkinson',
    family_name: 'Chris Wilkinson',
    identifiers: [{ identifier: '0000-0003-4921-6155', scheme: 'orcid' }],
  },
} as const

const publicAuthor = {
  person_or_org: {
    type: 'personal',
    family_name: 'Josiah Carberry',
    identifiers: [{ scheme: 'orcid', identifier: '0000-0002-1825-0097' }],
  },
} as const

const pseudonymAuthor = { person_or_org: { type: 'personal', family_name: 'Orange Panda' } } as const

const otherAuthors = (count: number) => ({
  person_or_org: { type: 'personal', family_name: `${count} other author${count === 1 ? '' : 's'}` },
})

const withCreators = (creators: ReadonlyArray<unknown>) =>
  Schema.decodeUnknownSync(Zenodo.Draft)({ ...draftSample, metadata: { ...draftSample.metadata, creators } })

test.each([
  [
    'a public persona, with 2 other authors',
    withCreators([existingAuthor, otherAuthors(2)]),
    publicPersona,
    [existingAuthor, publicAuthor, otherAuthors(1)],
  ],
  [
    'a pseudonym persona, with 3 other authors',
    withCreators([existingAuthor, otherAuthors(3)]),
    pseudonymPersona,
    [existingAuthor, pseudonymAuthor, otherAuthors(2)],
  ],
  [
    'the only other author',
    withCreators([existingAuthor, otherAuthors(1)]),
    publicPersona,
    [existingAuthor, publicAuthor],
  ],
  ['no other authors', draft, publicPersona, [existingAuthor, publicAuthor]],
  [
    'a public persona already listed',
    withCreators([existingAuthor, publicAuthor, otherAuthors(1)]),
    publicPersona,
    [existingAuthor, publicAuthor, otherAuthors(1)],
  ],
  [
    'a pseudonym persona already listed',
    withCreators([existingAuthor, pseudonymAuthor]),
    pseudonymPersona,
    [existingAuthor, pseudonymAuthor],
  ],
])('%s', (_name, draft, persona, expected) => {
  const actual = _.DraftWithAddedAuthor(draft, persona)

  expect(actual).toStrictEqual({ ...draft, metadata: { ...draft.metadata, creators: expected } })
})
