import { Effect } from 'effect'
import { EventSubscription } from '../Events/index.ts'
import * as Workflows from './Workflows/index.ts'

export const reactionsWorker = EventSubscription.make('PreprintReviews/Reactions', {
  PublicationOfPreprintReviewWasRequested: ({ preprintReviewId }) =>
    // oxlint-disable-next-line import/namespace
    Workflows.PublishPreprintReview.execute({ preprintReviewId }, { discard: true }),
  PreprintReviewWasPublished: ({ preprintReviewId }) =>
    Effect.all(
      [
        Workflows.NotifyCommunitySlackOfPreprintReview.execute({ reviewId: preprintReviewId }, { discard: true }),
        Workflows.NotifyPreprintServerOfReview.execute({ reviewId: preprintReviewId }, { discard: true }),
        Workflows.NotifyReviewRequestersOfReview.execute({ reviewId: preprintReviewId }, { discard: true }),
      ],
      { concurrency: 'unbounded' },
    ),
  PreprintReviewWasWithdrawn: ({ preprintReviewId }) =>
    Workflows.WithdrawPreprintReviewOnZenodo.execute({ preprintReviewId }, { discard: true }),
})
