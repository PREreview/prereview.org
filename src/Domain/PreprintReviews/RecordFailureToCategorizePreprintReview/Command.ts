import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly failedAt: Temporal.Instant
  readonly failureMessage: string
  readonly preprintReviewId: Uuid
}

export const Command = Commands.StatelessCommand({
  name: 'PreprintReviews.recordFailureToCategorizePreprintReview',
  decide: (input: Input) => new Events.FailedToCategorizeAPreprintReview(input),
})
