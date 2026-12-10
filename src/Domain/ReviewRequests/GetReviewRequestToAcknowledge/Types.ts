import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'
import type { ReviewRequestToAcknowledgeDetails } from './Query.ts'

export interface ReviewRequestToAcknowledge {
  readonly requester: ReviewRequestToAcknowledgeDetails['requester']
  readonly subject: PreprintTitle | DatasetTitle
}
