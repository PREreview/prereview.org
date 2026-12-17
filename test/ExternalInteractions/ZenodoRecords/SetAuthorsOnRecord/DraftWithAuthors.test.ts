import { Option, Schema } from 'effect'
import { PseudonymPersona, PublicPersona } from '../../../../src/Domain/Prereviewers/index.ts'
import { Zenodo } from '../../../../src/ExternalApis/index.ts'
import * as _ from '../../../../src/ExternalInteractions/ZenodoRecords/SetAuthorsOnRecord/DraftWithAuthors.ts'
import { Name } from '../../../../src/types/Name.ts'
import { OrcidId } from '../../../../src/types/OrcidId.ts'
import { Pseudonym } from '../../../../src/types/Pseudonym.ts'
import draftSample from '../../../ExternalApis/Zenodo/Samples/draft.json' with { type: 'json' }
import { expect, test } from '../../../vitest.ts'

const chris = new PublicPersona({
  name: Option.some(Name('Chris Wilkinson')),
  orcidId: OrcidId('0000-0003-4921-6155'),
})

const josiah = new PublicPersona({
  name: Option.some(Name('Josiah Carberry')),
  orcidId: OrcidId('0000-0002-1825-0097'),
})

const orangePanda = new PseudonymPersona({ pseudonym: Pseudonym('Orange Panda') })

const chrisCreator = {
  person_or_org: {
    type: 'personal',
    family_name: 'Chris Wilkinson',
    identifiers: [{ scheme: 'orcid', identifier: '0000-0003-4921-6155' }],
  },
} as const

const chrisCreatorAsStoredByZenodo = {
  affiliations: [],
  person_or_org: {
    type: 'personal',
    name: 'Chris Wilkinson',
    family_name: 'Chris Wilkinson',
    identifiers: [{ identifier: '0000-0003-4921-6155', scheme: 'orcid' }],
  },
} as const

const josiahCreator = {
  person_or_org: {
    type: 'personal',
    family_name: 'Josiah Carberry',
    identifiers: [{ scheme: 'orcid', identifier: '0000-0002-1825-0097' }],
  },
} as const

const orangePandaCreator = { person_or_org: { type: 'personal', family_name: 'Orange Panda' } } as const

const otherAuthors = (count: number) => ({
  person_or_org: { type: 'personal', family_name: `${count} other author${count === 1 ? '' : 's'}` },
})

const withCreators = (creators: ReadonlyArray<unknown>) =>
  Schema.decodeUnknownSync(Zenodo.Draft)({ ...draftSample, metadata: { ...draftSample.metadata, creators } })

test.each<[string, Zenodo.Draft, _.Authors, ReadonlyArray<unknown>]>([
  [
    'too many other authors',
    withCreators([chrisCreator, josiahCreator, otherAuthors(3)]),
    { named: [chris, josiah], anonymous: 1 },
    [chrisCreator, josiahCreator, otherAuthors(1)],
  ],
  [
    'a missing author',
    withCreators([chrisCreator, otherAuthors(2)]),
    { named: [chris, orangePanda], anonymous: 1 },
    [chrisCreator, orangePandaCreator, otherAuthors(1)],
  ],
  [
    'no other authors left',
    withCreators([chrisCreator, otherAuthors(1)]),
    { named: [chris, josiah], anonymous: 0 },
    [chrisCreator, josiahCreator],
  ],
  [
    'a changed name',
    withCreators([{ person_or_org: { ...josiahCreator.person_or_org, family_name: 'J. Carberry' } }]),
    { named: [josiah], anonymous: 0 },
    [josiahCreator],
  ],
  [
    'authors in a different order',
    withCreators([josiahCreator, chrisCreator]),
    { named: [chris, josiah], anonymous: 0 },
    [chrisCreator, josiahCreator],
  ],
])('sets the authors when there are %s', (_name, draft, authors, expected) => {
  const actual = _.DraftWithAuthors(draft, authors)

  expect(actual).toStrictEqual(Option.some(withCreators(expected)))
})

test.each<[string, Zenodo.Draft, _.Authors]>([
  [
    'with other authors',
    withCreators([chrisCreatorAsStoredByZenodo, orangePandaCreator, otherAuthors(2)]),
    { named: [chris, orangePanda], anonymous: 2 },
  ],
  ['without other authors', withCreators([chrisCreatorAsStoredByZenodo]), { named: [chris], anonymous: 0 }],
])("doesn't change anything when the authors are already right, %s", (_name, draft, authors) => {
  const actual = _.DraftWithAuthors(draft, authors)

  expect(actual).toStrictEqual(Option.none())
})
