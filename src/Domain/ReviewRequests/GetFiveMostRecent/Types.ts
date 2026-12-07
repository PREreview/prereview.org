import type { Temporal } from '@js-temporal/polyfill'
import type { FieldId } from '../../../types/field.ts'
import type { SubfieldId } from '../../../types/subfield.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export interface RecentReviewRequest {
  readonly published: Temporal.PlainDate
  readonly fields: ReadonlyArray<FieldId>
  readonly subfields: ReadonlyArray<SubfieldId>
  readonly preprint: PreprintTitle
}
