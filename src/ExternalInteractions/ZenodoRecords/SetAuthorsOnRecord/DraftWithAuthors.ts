import { Array, Equal, Match, Option } from 'effect'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import type { Zenodo } from '../../../ExternalApis/index.ts'

type Creator = NonNullable<Zenodo.Draft['metadata']['creators']>[number]

export interface Authors {
  readonly named: Array.NonEmptyReadonlyArray<Prereviewers.Persona>
  readonly anonymous: number
}

export const DraftWithAuthors = (draft: Zenodo.Draft, authors: Authors): Option.Option<Zenodo.Draft> => {
  const creators = [
    ...Array.map(authors.named, toCreator),
    ...(authors.anonymous > 0 ? [otherAuthorsCreator(authors.anonymous)] : []),
  ]

  if (haveTheSameAuthors(draft.metadata.creators ?? [], creators)) {
    return Option.none()
  }

  return Option.some({ ...draft, metadata: { ...draft.metadata, creators } })
}

// Zenodo adds its own fields to each creator, so only compare the ones we set.
const haveTheSameAuthors = (a: ReadonlyArray<Creator>, b: ReadonlyArray<Creator>): boolean =>
  a.length === b.length && Array.every(Array.zip(a, b), ([a, b]) => isTheSameAuthor(a, b))

const isTheSameAuthor = (a: Creator, b: Creator): boolean =>
  a.person_or_org.family_name === b.person_or_org.family_name && Equal.equals(getOrcidId(a), getOrcidId(b))

const getOrcidId = (creator: Creator): Option.Option<string> =>
  Option.map(
    Array.findFirst(creator.person_or_org.identifiers ?? [], identifier => identifier.scheme === 'orcid'),
    identifier => identifier.identifier,
  )

const toCreator = Match.typeTags<Prereviewers.Persona, Creator>()({
  PublicPersona: persona => ({
    person_or_org: {
      type: 'personal',
      family_name: persona.displayName,
      identifiers: [{ scheme: 'orcid', identifier: persona.orcidId }],
    },
  }),
  PseudonymPersona: persona => ({ person_or_org: { type: 'personal', family_name: persona.pseudonym } }),
})

const otherAuthorsCreator = (count: number): Creator => ({
  person_or_org: { type: 'personal', family_name: `${count} other author${count === 1 ? '' : 's'}` },
})
