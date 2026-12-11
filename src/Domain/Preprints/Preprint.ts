import { type Array, Data, Effect, Match, pipe, Schema, UndefinedOr } from 'effect'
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
  readonly _tag: 'PreprintTitle'
  id: PreprintId
  language: LanguageCode
  title: Html
}

export interface WithdrawnPreprintTitle {
  readonly _tag: 'WithdrawnPreprintTitle'
  id: PreprintId
  title?: {
    language: LanguageCode
    text: Html
  }
}

export class NotAPreprint extends Data.TaggedError('NotAPreprint')<{ cause?: unknown }> {}

export class PreprintIsNotFound extends Schema.TaggedError<PreprintIsNotFound>()('PreprintIsNotFound', {
  cause: Schema.optional(Schema.Defect()),
}) {}

export class PreprintIsUnavailable extends Data.TaggedError('PreprintIsUnavailable')<{ cause?: unknown }> {}

export const { Preprint, WithdrawnPreprint } = Data.taggedEnum<Preprint | WithdrawnPreprint>()

export const { PreprintTitle, WithdrawnPreprintTitle } = Data.taggedEnum<PreprintTitle | WithdrawnPreprintTitle>()

// For uses that need a preprint that hasn't been withdrawn: they fail as if the preprint were unavailable.
export const requireNotWithdrawn = (
  preprint: Preprint | WithdrawnPreprint,
): Effect.Effect<Preprint, PreprintIsUnavailable> =>
  preprint._tag === 'Preprint'
    ? Effect.succeed(preprint)
    : pipe(
        Effect.logError('Unable to use a preprint that has been withdrawn'),
        Effect.annotateLogs({ preprint: preprint.id }),
        Effect.andThen(new PreprintIsUnavailable({ cause: preprint })),
      )

// For uses that need a preprint's title: a withdrawn preprint's title if it survived, otherwise it's unavailable.
export const requirePreprintTitle: (
  title: PreprintTitle | WithdrawnPreprintTitle,
) => Effect.Effect<PreprintTitle, PreprintIsUnavailable> = Match.valueTags({
  PreprintTitle: title => Effect.succeed(title),
  WithdrawnPreprintTitle: withdrawnTitle =>
    UndefinedOr.match(withdrawnTitle.title, {
      onUndefined: () => new PreprintIsUnavailable({ cause: withdrawnTitle }),
      onDefined: title =>
        Effect.succeed(PreprintTitle({ id: withdrawnTitle.id, language: title.language, title: title.text })),
    }),
})
