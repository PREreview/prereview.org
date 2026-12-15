import { Data } from 'effect'
import type { PublishedDatasetReview } from '../../DatasetReviews/index.ts'
import type { PublishedPreprintReview } from '../../PreprintReviews/index.ts'

export type ReviewForInvitation = PublishedDatasetReview | PublishedPreprintReview

export class ReviewIsNotFound extends Data.TaggedError('ReviewIsNotFound')<{ cause?: unknown }> {}

export class ReviewIsUnavailable extends Data.TaggedError('ReviewIsUnavailable')<{ cause?: unknown }> {}
