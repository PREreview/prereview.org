import { Array, Match, Option } from 'effect'
import type * as Prereviewers from '../../../Domain/Prereviewers/index.ts'
import type { Zenodo } from '../../../ExternalApis/index.ts'

type Creator = NonNullable<Zenodo.Draft['metadata']['creators']>[number]

export const DraftWithAddedAuthor = (draft: Zenodo.Draft, persona: Prereviewers.Persona): Zenodo.Draft => {
  const creators = draft.metadata.creators ?? []

  if (Array.some(creators, isPersona(persona))) {
    return draft
  }

  const otherAuthors = Option.flatMap(Array.last(creators), getOtherAuthorsCount)

  const named = Option.isSome(otherAuthors) ? Array.dropRight(creators, 1) : creators

  return {
    ...draft,
    metadata: {
      ...draft.metadata,
      creators: [
        ...named,
        toCreator(persona),
        ...Option.match(otherAuthors, {
          onNone: () => [],
          onSome: count => (count > 1 ? [otherAuthorsCreator(count - 1)] : []),
        }),
      ],
    },
  }
}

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

const isPersona = (persona: Prereviewers.Persona) => (creator: Creator) =>
  Match.valueTags(persona, {
    PublicPersona: persona =>
      Array.some(
        creator.person_or_org.identifiers ?? [],
        identifier => identifier.scheme === 'orcid' && identifier.identifier === persona.orcidId,
      ),
    PseudonymPersona: persona =>
      creator.person_or_org.identifiers === undefined && creator.person_or_org.family_name === persona.pseudonym,
  })

const getOtherAuthorsCount = (creator: Creator): Option.Option<number> =>
  Option.map(
    Option.fromNullishOr(/^([1-9][0-9]*) other authors?$/.exec(creator.person_or_org.family_name ?? '')),
    ([, count]) => Number(count),
  )

const otherAuthorsCreator = (count: number): Creator => ({
  person_or_org: { type: 'personal', family_name: `${count} other author${count === 1 ? '' : 's'}` },
})
