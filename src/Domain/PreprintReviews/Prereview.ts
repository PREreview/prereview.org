import { Data, Effect, pipe, type Array } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../html.ts'
import type { Doi } from '../../types/Doi.ts'
import type { Name } from '../../types/Name.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { TopicId } from '../../types/Topic.ts'
import type { ClubName } from '../Clubs/index.ts'
import type { PreprintId } from '../Preprints/index.ts'
import { NoLongerAvailablePreprint, PrereviewIsUnavailable } from './GetPublishedPreprintReview/index.ts'

export class Prereview extends Data.TaggedClass('Prereview')<{
  addendum?: Html
  authors: {
    named: Array.NonEmptyReadonlyArray<{ name: Name; orcid?: OrcidId }>
    anonymous: number
  }
  club?: ClubName
  doi: Doi
  id: number
  language?: LanguageCode
  license: 'CC0-1.0' | 'CC-BY-4.0'
  published: Temporal.PlainDate
  preprint:
    | {
        id: PreprintId
        language: LanguageCode
        title: Html
        url: URL
      }
    | NoLongerAvailablePreprint
  live: boolean
  requested: boolean
  structured: boolean
  text: Html
  topics?: ReadonlyArray<TopicId>
}> {}

export interface PreprintPrereview {
  authors: {
    named: Array.NonEmptyReadonlyArray<{ name: Name; orcid?: OrcidId }>
    anonymous: number
  }
  club?: ClubName
  id: number
  language?: LanguageCode
  text: Html
}

export type PrereviewOfAnAvailablePreprint = Prereview & {
  preprint: Exclude<Prereview['preprint'], NoLongerAvailablePreprint>
}

export const hasAvailablePreprint = (prereview: Prereview): prereview is PrereviewOfAnAvailablePreprint =>
  !(prereview.preprint instanceof NoLongerAvailablePreprint)

// For uses that can't do without the preprint's details: they fail as if the review were unavailable.
export const requireAvailablePreprint = (
  prereview: Prereview,
): Effect.Effect<PrereviewOfAnAvailablePreprint, PrereviewIsUnavailable> =>
  hasAvailablePreprint(prereview)
    ? Effect.succeed(prereview)
    : pipe(
        Effect.logError('Unable to use a PREreview of a preprint that is no longer available'),
        Effect.annotateLogs({ error: prereview.preprint }),
        Effect.andThen(new PrereviewIsUnavailable({ cause: prereview.preprint })),
      )
