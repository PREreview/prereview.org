import { EventSubscription } from '../Events/index.ts'
import * as Workflows from './Workflows/index.ts'

export const reactionsWorker = EventSubscription.make('PreprintReviews/Reactions', {
  PublicationOfPreprintReviewWasRequested: ({ preprintReviewId }) =>
    // oxlint-disable-next-line import/namespace
    Workflows.PublishPreprintReview.execute({ preprintReviewId }, { discard: true }),
  PreprintReviewWasWithdrawn: ({ preprintReviewId }) =>
    Workflows.WithdrawPreprintReviewOnZenodo.execute({ preprintReviewId }, { discard: true }),
})
