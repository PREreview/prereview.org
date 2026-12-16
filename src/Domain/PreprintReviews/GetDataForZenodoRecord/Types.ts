import type { Option } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { Html } from '../../../html.ts'
import type { Name } from '../../../types/index.ts'
import type { ClubName } from '../../Clubs/index.ts'
import type * as Events from '../../Events/index.ts'
import type { PreprintId } from '../../Preprints/index.ts'
import type { Persona } from '../../Prereviewers/index.ts'
import type { PublishedPreprintReview } from '../GetPublishedPreprintReview/index.ts'

export interface DataForZenodoRecord {
  readonly persona: Persona
  readonly anonymousAuthors: number
  readonly club: Option.Option<ClubName>
  readonly language: LanguageCode
  readonly content: PublishedPreprintReview['content']
  readonly competingInterests: Events.UnpublishedPreprintReviewImported['competingInterests']
  readonly useOfAi: Events.UnpublishedPreprintReviewImported['useOfAi']
  readonly license: Events.UnpublishedPreprintReviewImported['license']
  readonly requested: boolean
  readonly preprint: { readonly id: PreprintId; readonly title: Html }
  readonly subjects: ReadonlyArray<{ readonly id: URL; readonly name: Name.Name }>
}
