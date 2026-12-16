import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import type * as TE from 'fp-ts/lib/TaskEither.js'
import type { EmailAddress } from './types/EmailAddress.ts'
import type { OrcidId } from './types/OrcidId.ts'
import type { Uuid } from './types/Uuid.ts'

export type AuthorInvite = OpenAuthorInvite | DeclinedAuthorInvite | AssignedAuthorInvite | CompletedAuthorInvite

export interface OpenAuthorInvite {
  readonly status: 'open'
  readonly emailAddress: EmailAddress
  readonly review: number
}

export interface DeclinedAuthorInvite {
  readonly status: 'declined'
  readonly review: number
}

export interface AssignedAuthorInvite {
  readonly status: 'assigned'
  readonly emailAddress: EmailAddress
  readonly orcid: OrcidId
  readonly persona?: 'public' | 'pseudonym'
  readonly review: number
}

export interface CompletedAuthorInvite {
  readonly status: 'completed'
  readonly orcid: OrcidId
  readonly review: number
}

export interface CreateAuthorInviteEnv {
  createAuthorInvite: (authorInvite: OpenAuthorInvite) => TE.TaskEither<'unavailable', Uuid>
}

export const createAuthorInvite = (
  authorInvite: OpenAuthorInvite,
): RTE.ReaderTaskEither<CreateAuthorInviteEnv, 'unavailable', Uuid> =>
  RTE.asksReaderTaskEither(RTE.fromTaskEitherK(({ createAuthorInvite }) => createAuthorInvite(authorInvite)))
