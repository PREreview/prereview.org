import { Data } from 'effect'
import type { Doi, Uuid } from '../../../types/index.ts'
import type { Dataset } from '../../Datasets/index.ts'
import type { PublishedPreprintReview } from '../../PreprintReviews/index.ts'

export class PreprintPrereviewForAnOrcidRecord extends Data.TaggedClass('PreprintPrereviewForAnOrcidRecord')<{
  id: Uuid.Uuid | number
  doi: Doi.Doi
  published: Temporal.PlainDate
  preprint: PublishedPreprintReview['preprint']
}> {}

export class DatasetPrereviewForAnOrcidRecord extends Data.TaggedClass('DatasetPrereviewForAnOrcidRecord')<{
  id: Uuid.Uuid
  doi: Doi.Doi
  published: Temporal.PlainDate
  dataset: Dataset
}> {}

export class PrereviewsAreUnavailable extends Data.TaggedError('PrereviewsAreUnavailable')<{ cause?: unknown }> {}
