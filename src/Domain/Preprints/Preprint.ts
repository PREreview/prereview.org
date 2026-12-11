import { type Array, Data, Schema } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../html.ts'
import type { PartialDate } from '../../time.ts'
import type { Name } from '../../types/Name.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { PreprintId } from './PreprintId.ts'

export interface Preprint {
  readonly _tag: 'Preprint'
  abstract?: {
    language: LanguageCode
    text: Html
  }
  authors: Array.NonEmptyReadonlyArray<{
    name: Name
    orcid?: OrcidId
  }>
  id: PreprintId
  posted: PartialDate
  title: {
    language: LanguageCode
    text: Html
  }
  url: URL
}

export interface WithdrawnPreprint {
  readonly _tag: 'WithdrawnPreprint'
  abstract?: {
    language: LanguageCode
    text: Html
  }
  authors?: Array.NonEmptyReadonlyArray<{
    name: Name
    orcid?: OrcidId
  }>
  id: PreprintId
  posted?: PartialDate
  title?: {
    language: LanguageCode
    text: Html
  }
}

export interface PreprintTitle {
  id: PreprintId
  language: LanguageCode
  title: Html
}

export class NotAPreprint extends Data.TaggedError('NotAPreprint')<{ cause?: unknown }> {}

export class PreprintIsNotFound extends Schema.TaggedError<PreprintIsNotFound>()('PreprintIsNotFound', {
  cause: Schema.optional(Schema.Defect()),
}) {}

export class PreprintIsUnavailable extends Data.TaggedError('PreprintIsUnavailable')<{ cause?: unknown }> {}

export const { Preprint, WithdrawnPreprint } = Data.taggedEnum<Preprint | WithdrawnPreprint>()
