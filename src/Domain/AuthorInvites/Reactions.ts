import { Effect } from 'effect'
import { EventSubscription } from '../Events/index.ts'
import * as Workflows from './Workflows/index.ts'

export const reactionsWorker = EventSubscription.make('AuthorInvites/Reactions', {
  AuthorChoicesForAReviewConfirmed: ({ reviewId, orcidId }) =>
    typeof reviewId === 'number'
      ? Workflows.AddAuthorToZenodoRecord.execute({ reviewId, orcidId }, { discard: true })
      : // oxlint-disable-next-line import/namespace
        Workflows.SetAuthorsOnZenodoRecord.execute(
          { reviewId, cause: { _tag: 'AuthorChoicesConfirmed', orcidId } },
          { discard: true },
        ),
  AuthorInviteAccepted: ({ reviewId, invitationId }) =>
    typeof reviewId === 'number'
      ? Effect.void
      : // oxlint-disable-next-line import/namespace
        Workflows.SetAuthorsOnZenodoRecord.execute(
          { reviewId, cause: { _tag: 'InviteAccepted', invitationId } },
          { discard: true },
        ),
  DatasetReviewWasPublished: event =>
    Workflows.SendAuthorInviteEmails.execute({ reviewId: event.datasetReviewId }, { discard: true }),
  PreprintReviewWasPublished: event =>
    Workflows.SendAuthorInviteEmails.execute({ reviewId: event.preprintReviewId }, { discard: true }),
})
