import { Data, type Array } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Doi } from '../../types/Doi.ts'
import type { FieldId } from '../../types/field.ts'
import type { Uuid } from '../../types/index.ts'
import type { Name } from '../../types/Name.ts'
import type { SubfieldId } from '../../types/subfield.ts'
import type { ClubName } from '../Clubs/index.ts'
import type * as Datasets from '../Datasets/index.ts'
import type * as PreprintReviews from '../PreprintReviews/index.ts'
import type * as Prereviewers from '../Prereviewers/index.ts'

export interface RecentPrereviews {
  readonly currentPage: number
  readonly totalPages: number
  readonly field?: FieldId
  readonly language?: LanguageCode
  readonly recentPrereviews: Array.NonEmptyReadonlyArray<RecentPreprintPrereview | RecentDatasetPrereview>
}

export class RecentPreprintPrereview extends Data.TaggedClass('RecentPreprintPrereview')<{
  id: Uuid.Uuid | number
  club?: ClubName
  reviewers: {
    named: Array.NonEmptyReadonlyArray<Name>
    anonymous: number
  }
  published: Temporal.PlainDate
  fields: ReadonlyArray<FieldId>
  subfields: ReadonlyArray<SubfieldId>
  preprint:
    PreprintReviews.AvailablePreprint | PreprintReviews.NoLongerAvailablePreprint | PreprintReviews.WithdrawnPreprint
}> {}

export class RecentDatasetPrereview extends Data.TaggedClass('RecentDatasetPrereview')<{
  author: Prereviewers.Persona
  otherAuthors: ReadonlyArray<Prereviewers.Persona>
  anonymousAuthors: number
  club?: ClubName
  dataset: Datasets.DatasetTitle
  doi: Doi
  id: Uuid.Uuid
  published: Temporal.PlainDate
}> {}

export class PrereviewIsNotFound extends Data.TaggedError('PrereviewIsNotFound') {}

export class PrereviewIsUnavailable extends Data.TaggedError('PrereviewIsUnavailable')<{ cause?: unknown }> {}

export class PrereviewWasRemoved extends Data.TaggedError('PrereviewWasRemoved') {}

export class PrereviewsAreUnavailable extends Data.TaggedError('PrereviewsAreUnavailable') {}

export class PrereviewsPageNotFound extends Data.TaggedError('PrereviewsPageNotFound') {}
