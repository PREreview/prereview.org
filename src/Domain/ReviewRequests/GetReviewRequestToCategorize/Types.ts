import type { DatasetTitle } from '../../Datasets/index.ts'
import type { PreprintTitle } from '../../Preprints/index.ts'

export interface ReviewRequestToCategorize {
  readonly subject: PreprintTitle | DatasetTitle
}
