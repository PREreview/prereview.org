import { Data, type Option } from 'effect'
import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export type ReviewRequestForAPrereviewer = PreprintReviewRequestForAPrereviewer | DatasetReviewRequestForAPrereviewer

export class PreprintReviewRequestForAPrereviewer extends Data.TaggedClass('PreprintReviewRequestForAPrereviewer')<{
  readonly preprint: PreprintTitle
  readonly persona: Option.Option<'public' | 'pseudonym'>
  readonly published: boolean
}> {}

export class DatasetReviewRequestForAPrereviewer extends Data.TaggedClass('DatasetReviewRequestForAPrereviewer')<{
  readonly dataset: DatasetTitle
  readonly persona: Option.Option<'public' | 'pseudonym'>
  readonly published: boolean
}> {}
