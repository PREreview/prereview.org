import { Data, type Option } from 'effect'
import type { Name } from '../../../types/index.ts'
import type { Preprint } from '../../Preprints/index.ts'

export type ReviewRequestToShareOnTheCommunitySlack = ReviewRequestForAPreprintToShareOnTheCommunitySlack

export interface ReviewRequestForAPreprintToShareOnTheCommunitySlack {
  readonly _tag: 'ReviewRequestForAPreprintToShare'
  readonly author: Option.Option<Name.Name>
  readonly preprint: Preprint
}

export class ReviewRequestIsUnavailable extends Data.TaggedError('ReviewRequestIsUnavailable')<{ cause?: unknown }> {}
