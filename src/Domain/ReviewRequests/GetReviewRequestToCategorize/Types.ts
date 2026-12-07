import { Data } from 'effect'
import type { PreprintTitle } from '../../Preprints/index.ts'

export interface ReviewRequestToCategorize {
  readonly preprint: PreprintTitle
}

export class ReviewRequestIsUnavailable extends Data.TaggedError('ReviewRequestIsUnavailable')<{ cause?: unknown }> {}
