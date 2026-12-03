import { EventSubscription } from '../Events/index.ts'
import * as Workflows from './Workflows/index.ts'

export const reactionsWorker = EventSubscription.make('PreprintReviews/Reactions', {
  PreprintReviewWasWithdrawn: ({ preprintReviewId }) =>
    Workflows.WithdrawPreprintReviewOnZenodo.execute({ preprintReviewId }, { discard: true }),
})
