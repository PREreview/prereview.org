import { Data } from 'effect'
import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export interface ReviewRequestToCategorize {
  readonly subject: PreprintTitle | DatasetTitle
}

export class ReviewRequestIsUnavailable extends Data.TaggedError('ReviewRequestIsUnavailable')<{ cause?: unknown }> {}
