import { type HashSet, pipe } from 'effect'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import type * as TE from 'fp-ts/lib/TaskEither.js'
import type { NonEmptyString } from './types/NonEmptyString.ts'
import type { OrcidId } from './types/OrcidId.ts'

export interface OrcidToken {
  readonly accessToken: NonEmptyString
  readonly scopes: HashSet.HashSet<NonEmptyString>
}

export interface EditOrcidTokenEnv {
  saveOrcidToken: (orcid: OrcidId, orcidToken: OrcidToken) => TE.TaskEither<'unavailable', void>
}

export interface DeleteOrcidTokenEnv {
  deleteOrcidToken: (orcid: OrcidId) => TE.TaskEither<'unavailable', void>
}

export const saveOrcidToken = (
  orcid: OrcidId,
  orcidToken: OrcidToken,
): RTE.ReaderTaskEither<EditOrcidTokenEnv, 'unavailable', void> =>
  RTE.asksReaderTaskEither(RTE.fromTaskEitherK(({ saveOrcidToken }) => saveOrcidToken(orcid, orcidToken)))

export const deleteOrcidToken = (orcid: OrcidId) =>
  pipe(
    RTE.ask<DeleteOrcidTokenEnv>(),
    RTE.chainTaskEitherK(({ deleteOrcidToken }) => deleteOrcidToken(orcid)),
  )
