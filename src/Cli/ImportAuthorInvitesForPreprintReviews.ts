import { Array, Console, Effect, Match, Option, pipe, Result, Schema, Stdio, Stream } from 'effect'
import { Command } from 'effect/cli'
import { AuthorInvites } from '../Domain/AuthorInvites/index.ts'
import { EmailAddress, OrcidId, Uuid } from '../types/index.ts'

const InviteToImportSchema = Schema.Struct({
  invitationId: Uuid.UuidSchema,
  preprintReviewId: Schema.Int,
  status: Schema.TaggedUnion({
    Open: { emailAddress: EmailAddress.EmailAddressSchema },
    Declined: {},
    Assigned: {
      emailAddress: EmailAddress.EmailAddressSchema,
      orcidId: OrcidId.OrcidIdSchema,
      persona: Schema.optional(Schema.Literals(['public', 'pseudonym'])),
    },
    Completed: { orcidId: OrcidId.OrcidIdSchema },
  }),
})

type InviteToImport = typeof InviteToImportSchema.Type

const toInput = (
  invite: InviteToImport,
): Parameters<AuthorInvites['Service']['importAuthorInviteForAPreprintReview']>[0] => ({
  invitationId: invite.invitationId,
  preprintReviewId: invite.preprintReviewId,
  status: Match.valueTags(invite.status, {
    Open: status => ({ ...status, emailAddress: Option.some(status.emailAddress) }),
    Declined: status => status,
    Assigned: status => ({ ...status, emailAddress: Option.some(status.emailAddress) }),
    Completed: status => status,
  }),
})

const program = Effect.fnUntraced(function* () {
  const authorInvites = yield* AuthorInvites

  const stdio = yield* Stdio.Stdio

  const input = yield* Stream.mkString(Stream.decodeText(stdio.stdin))

  const items = yield* Schema.decodeEffect(Schema.fromJsonString(Schema.Array(InviteToImportSchema)))(input)

  yield* Console.log(`importing ${Array.length(items)} author invites`)

  const results = yield* Effect.forEach(items, item =>
    pipe(
      authorInvites.importAuthorInviteForAPreprintReview(toInput(item)),
      Effect.result,
      Effect.map(Result.mapError(error => ({ id: item.invitationId, error }))),
    ),
  )

  const [successes, failures] = Array.separate(results)

  yield* Console.log(`successfully processed ${Array.length(successes)} author invites`)

  if (Array.isArrayNonEmpty(failures)) {
    yield* Console.error(`failed to import ${Array.length(failures)} author invites:`)
    yield* Effect.forEach(failures, ({ id, error }) =>
      Console.error(
        `  ${id}: ${error._tag === 'UnexpectedPreviousImport' ? `${error._tag} (${error.difference} differs)` : error._tag}`,
      ),
    )
  }
})

export const ImportAuthorInvitesForPreprintReviews = Command.make(
  'import-author-invites-for-preprint-reviews',
  {},
  program,
)
