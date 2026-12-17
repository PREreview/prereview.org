import { Effect, Schema } from 'effect'
import { Email } from '../../../ExternalInteractions/index.ts'
import { Temporal } from '../../../types/index.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import * as Prereviewers from '../../Prereviewers/index.ts'
import { AuthorInvites } from '../AuthorInvites.ts'

export class FailedToSendAuthorInviteEmails extends Schema.TaggedError<FailedToSendAuthorInviteEmails>()(
  'FailedToInviteAuthors',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export const SendAuthorInviteEmails = Effect.fn('AuthorInvites.sendAuthorInviteEmails')(
  function* (reviewId: Uuid) {
    const authorInvites = yield* AuthorInvites
    const email = yield* Email.Email

    const { inviter, subject, invitations } = yield* DatasetReviewQueries.getDataForAuthorInviteEmails(reviewId)

    yield* Effect.forEach(
      invitations,
      Effect.fnUntraced(function* (invitation) {
        if (yield* authorInvites.hasAnEmailToInviteAuthorBeenSent(invitation.invitationId)) {
          return
        }

        yield* email.inviteAuthorToReview({
          invitationId: invitation.invitationId,
          inviter: Prereviewers.getPersonaName(inviter),
          invitee: { name: invitation.name, emailAddress: invitation.emailAddress },
          subject,
        })

        yield* authorInvites.recordEmailSentToInviteAuthor({
          invitationId: invitation.invitationId,
          sentAt: yield* Temporal.currentInstant,
        })
      }, Effect.uninterruptible),
      { concurrency: 'unbounded', discard: true },
    )
  },
  Effect.tapError(error =>
    Effect.logError('Failed to send author invite emails for review').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new FailedToSendAuthorInviteEmails({ cause: error })),
)
