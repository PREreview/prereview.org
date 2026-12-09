import { type Array, Data, Schema } from 'effect'
import type * as Datasets from '../Datasets/index.ts'
import type * as Preprints from '../Preprints/index.ts'

export class FailedToProcessReceivedReviewRequest extends Schema.TaggedError<FailedToProcessReceivedReviewRequest>()(
  'FailedToProcessReceivedReviewRequest',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class FailedToCategorizeReviewRequest extends Schema.TaggedError<FailedToCategorizeReviewRequest>()(
  'FailedToCategorizeReviewRequest',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class FailedToAcknowledgeReviewRequest extends Schema.TaggedError<FailedToAcknowledgeReviewRequest>()(
  'FailedToAcknowledgeReviewRequest',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class FailedToNotifyCommunitySlack extends Schema.TaggedError<FailedToNotifyCommunitySlack>()(
  'FailedToNotifyCommunitySlack',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class WorkIsNotFound extends Schema.TaggedError<WorkIsNotFound>()('WorkIsNotFound', {
  cause: Schema.optional(Schema.Defect()),
}) {}

export class ReviewRequestWasAlreadyStarted extends Data.TaggedError('ReviewRequestWasAlreadyStarted')<{
  cause?: unknown
}> {}

export class ReviewRequestWasAlreadyCategorized extends Schema.TaggedError<ReviewRequestWasAlreadyCategorized>()(
  'ReviewRequestWasAlreadyCategorized',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class ReviewRequestCannotBeAcknowledged extends Data.TaggedError('ReviewRequestCannotBeAcknowledged')<{
  cause?: unknown
}> {}

export class ReviewRequestWasAlreadyAcknowledged extends Data.TaggedError('ReviewRequestWasAlreadyAcknowledged')<{
  cause?: unknown
}> {}

export class ReviewRequestWasAlreadySharedOnTheCommunitySlack extends Schema.TaggedError<ReviewRequestWasAlreadySharedOnTheCommunitySlack>()(
  'ReviewRequestWasAlreadySharedOnTheCommunitySlack',
  { cause: Schema.optional(Schema.Defect()) },
) {}

export class NoReviewRequestsFound extends Data.TaggedError('NoReviewRequestsFound')<{ cause?: unknown }> {}

export class ReviewRequestNotReadyToBePublished extends Data.TaggedError('ReviewRequestNotReadyToBePublished')<{
  missing: Array.NonEmptyReadonlyArray<
    'PersonaForAReviewRequestWasChosen' | 'ContactAddressVerified' | 'DecisionOnReviewNotifications'
  >
}> {}

export class ReviewRequestHasBeenPublished extends Data.TaggedError('ReviewRequestHasBeenPublished')<{
  subject?: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  cause?: unknown
}> {}

export class ReviewRequestHasBeenAccepted extends Data.TaggedError('ReviewRequestHasBeenAccepted')<{
  cause?: unknown
}> {}

export class ReviewRequestHasNotBeenAccepted extends Data.TaggedError('ReviewRequestHasNotBeenAccepted')<{
  cause?: unknown
}> {}

export class ReviewRequestSubjectHasAlreadyBeenRecognized extends Data.TaggedError(
  'ReviewRequestSubjectHasAlreadyBeenRecognized',
)<{ cause?: unknown }> {}

export class ReviewRequestSubjectHasNotBeenRecognized extends Data.TaggedError(
  'ReviewRequestSubjectHasNotBeenRecognized',
)<{ cause?: unknown }> {}

export class ReviewRequestHasBeenRejected extends Data.TaggedError('ReviewRequestHasBeenRejected')<{
  cause?: unknown
}> {}

export class ReviewRequestHasBeenWithdrawn extends Data.TaggedError('ReviewRequestHasBeenWithdrawn')<{
  cause?: unknown
}> {}

export class UnknownReviewRequest extends Data.TaggedError('UnknownReviewRequest')<{ cause?: unknown }> {}

export class ReviewRequestsAreUnavailable extends Data.TaggedError('ReviewRequestsAreUnavailable')<{
  cause?: unknown
}> {}
