import { Data } from 'effect'
import type { SubfieldId } from '../../../types/subfield.ts'
import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export type ReviewRequestForPrereviewer = PreprintReviewRequestForPrereviewer | DatasetReviewRequestForPrereviewer

export class PreprintReviewRequestForPrereviewer extends Data.TaggedClass('PreprintReviewRequestForPrereviewer')<{
  readonly published: Temporal.PlainDate
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: PreprintTitle
}> {}

export class DatasetReviewRequestForPrereviewer extends Data.TaggedClass('DatasetReviewRequestForPrereviewer')<{
  readonly published: Temporal.PlainDate
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly dataset: DatasetTitle
}> {}
