import { Array, Filter, pipe } from 'effect'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { ClubDetails, ClubName } from './Clubs.ts'

export type Input = OrcidId

export type Result = ReadonlyArray<ClubName>

export const GetClubsThatAPrereviewerLeads =
  (clubs: Array.NonEmptyReadonlyArray<ClubDetails>) =>
  (input: Input): Result =>
    Array.filterMap(
      clubs,
      pipe(
        Filter.fromPredicate((club: ClubDetails) => Array.contains(club.leads, input)),
        Filter.map(club => ({ id: club.id, language: club.name.language, name: club.name.text, slug: club.slug })),
      ),
    )
