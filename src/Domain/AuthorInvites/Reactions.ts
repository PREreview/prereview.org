import { EventSubscription } from '../Events/index.ts'
import * as Workflows from './Workflows/index.ts'

export const reactionsWorker = EventSubscription.make('AuthorInvites/Reactions', {
  AuthorChoicesForAReviewConfirmed: event =>
    Workflows.AddAuthorToZenodoRecord.execute({ reviewId: event.reviewId, orcidId: event.orcidId }, { discard: true }),
  DatasetReviewWasPublished: event =>
    Workflows.SendAuthorInviteEmails.execute({ reviewId: event.datasetReviewId }, { discard: true }),
  PreprintReviewWasPublished: event =>
    Workflows.SendAuthorInviteEmails.execute({ reviewId: event.preprintReviewId }, { discard: true }),
})
