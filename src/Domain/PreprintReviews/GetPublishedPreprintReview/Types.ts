import { Data, type Array } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../../html.ts'
import type { Doi } from '../../../types/Doi.ts'
import type { TopicId } from '../../../types/Topic.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import type { ClubName } from '../../Clubs/index.ts'
import type * as Events from '../../Events/index.ts'
import type { IndeterminatePreprintId, PreprintId } from '../../Preprints/index.ts'
import type { Persona } from '../../Prereviewers/index.ts'

export class PublishedPreprintReview extends Data.TaggedClass('PublishedPreprintReview')<{
  addendum?: Html
  authors: {
    named: Array.NonEmptyReadonlyArray<Persona>
    anonymous: number
  }
  club?: ClubName
  competingInterests: (typeof Events.PreprintReviewImported.Type)['competingInterests']
  content:
    | { readonly _tag: 'Full'; readonly text: Html }
    | { readonly _tag: 'Structured'; readonly questions: typeof Events.StructuredPrereviewSchema.Type }
  doi: Doi
  id: Uuid | number
  language?: LanguageCode
  license: 'CC0-1.0' | 'CC-BY-4.0'
  published: Temporal.Instant | Temporal.PlainDate
  preprint: AvailablePreprint | NoLongerAvailablePreprint | WithdrawnPreprint
  live: boolean
  requested: boolean
  topics: ReadonlyArray<TopicId>
  useOfAi: (typeof Events.PreprintReviewImported.Type)['useOfAi']
}> {}

export class AvailablePreprint extends Data.TaggedClass('AvailablePreprint')<{
  id: PreprintId
  language: LanguageCode
  title: Html
  url: URL
}> {}

export class NoLongerAvailablePreprint extends Data.TaggedClass('NoLongerAvailablePreprint')<{
  id: IndeterminatePreprintId
}> {}

export class WithdrawnPreprint extends Data.TaggedClass('WithdrawnPreprint')<{
  id: PreprintId
  title?: {
    language: LanguageCode
    text: Html
  }
}> {}

export class PrereviewIsNotFound extends Data.TaggedError('PrereviewIsNotFound') {}

export class PrereviewIsUnavailable extends Data.TaggedError('PrereviewIsUnavailable')<{ cause?: unknown }> {}

export class PrereviewWasRemoved extends Data.TaggedError('PrereviewWasRemoved') {}
