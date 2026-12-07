import { Data } from 'effect'
import type { PreprintTitle } from '../../Preprints/index.ts'
import type { ReviewRequestToAcknowledgeDetails } from './Query.ts'

export interface ReviewRequestToAcknowledge {
  readonly requester: ReviewRequestToAcknowledgeDetails['requester']
  readonly preprint: PreprintTitle
}

export class ReviewRequestIsUnavailable extends Data.TaggedError('ReviewRequestIsUnavailable')<{ cause?: unknown }> {}
