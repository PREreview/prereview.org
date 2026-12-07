import { Data, type Option } from 'effect'
import type { Name } from '../../../types/index.ts'
import type { Dataset } from '../../Datasets/index.ts'
import type { Preprint } from '../../Preprints/index.ts'

export type ReviewRequestToShareOnTheCommunitySlack =
  ReviewRequestForAPreprintToShareOnTheCommunitySlack | ReviewRequestForADatasetToShareOnTheCommunitySlack

export interface ReviewRequestForAPreprintToShareOnTheCommunitySlack {
  readonly _tag: 'ReviewRequestForAPreprintToShare'
  readonly author: Option.Option<Name.Name>
  readonly preprint: Preprint
}

export interface ReviewRequestForADatasetToShareOnTheCommunitySlack {
  readonly _tag: 'ReviewRequestForADatasetToShare'
  readonly author: Option.Option<Name.Name>
  readonly dataset: Dataset
}

export class ReviewRequestIsUnavailable extends Data.TaggedError('ReviewRequestIsUnavailable')<{ cause?: unknown }> {}
