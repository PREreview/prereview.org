import type { Temporal } from '@js-temporal/polyfill'
import { type Array, Data } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { FieldId } from '../../../types/field.ts'
import type { SubfieldId } from '../../../types/subfield.ts'
import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export interface PageOfReviewRequests {
  readonly currentPage: number
  readonly totalPages: number
  readonly field?: FieldId
  readonly language?: LanguageCode
  readonly reviewRequests: Array.NonEmptyReadonlyArray<PublishedReviewRequest>
}

export type PublishedReviewRequest = PublishedPreprintReviewRequest | PublishedDatasetReviewRequest

export class PublishedPreprintReviewRequest extends Data.TaggedClass('PublishedPreprintReviewRequest')<{
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: PreprintTitle
}> {}

export class PublishedDatasetReviewRequest extends Data.TaggedClass('PublishedDatasetReviewRequest')<{
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly dataset: DatasetTitle
}> {}

export class ReviewRequestsNotFound extends Data.TaggedError('ReviewRequestsNotFound')<{ cause?: unknown }> {}
