import { Array, Data, Option, Result } from 'effect'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type { IndeterminatePreprintId } from '../../Preprints/index.ts'

export type Input = Uuid

export interface PreprintReviewToCategorize {
  readonly preprintId: IndeterminatePreprintId
  readonly content: Events.UnpublishedPreprintReviewImported['content']
}

export class UnknownPreprintReview extends Data.TaggedError('UnknownPreprintReview') {}

export type Error = UnknownPreprintReview

export type Result = Result.Result<PreprintReviewToCategorize, Error>

const createFilter = (preprintReviewId: Input) =>
  Events.EventFilter({ types: ['UnpublishedPreprintReviewImported'], predicates: { preprintReviewId } })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.fromOption(
    Option.map(Array.findLast(events, Events.matches(createFilter(input))), ({ preprintId, content }) => ({
      preprintId,
      content,
    })),
    () => new UnknownPreprintReview(),
  )

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getPreprintReviewToCategorize.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
