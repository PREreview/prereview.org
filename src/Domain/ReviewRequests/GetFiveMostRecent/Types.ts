import type { Temporal } from '@js-temporal/polyfill'
import { Data } from 'effect'
import type { FieldId } from '../../../types/field.ts'
import type { SubfieldId } from '../../../types/subfield.ts'
import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export type RecentReviewRequest = RecentPreprintReviewRequest | RecentDatasetReviewRequest

export class RecentPreprintReviewRequest extends Data.TaggedClass('RecentPreprintReviewRequest')<{
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: PreprintTitle
}> {}

export class RecentDatasetReviewRequest extends Data.TaggedClass('RecentDatasetReviewRequest')<{
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly dataset: DatasetTitle
}> {}
