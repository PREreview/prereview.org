import { Array, Data, Option, Result } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = Uuid

export interface PublicationStatus {
  readonly authorId: OrcidId.OrcidId
  readonly status: 'NotRequested' | 'BeingPublished' | 'Published'
}

export class UnknownPreprintReview extends Data.TaggedError('UnknownPreprintReview') {}

export type Error = UnknownPreprintReview

export type Result = Result.Result<PublicationStatus, Error>

const createFilter = (preprintReviewId: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'PublicationOfPreprintReviewWasRequested',
      'PreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  const imported = Array.findLast(filteredEvents, event => event._tag === 'UnpublishedPreprintReviewImported')

  if (Option.isNone(imported)) {
    return Result.fail(new UnknownPreprintReview())
  }

  return Result.succeed({ authorId: imported.value.authorId, status: getStatus(filteredEvents) })
}

const getStatus = (events: ReadonlyArray<Events.Event>): PublicationStatus['status'] => {
  const tags = Array.map(events, event => event._tag)

  if (Array.contains(tags, 'PreprintReviewWasPublished')) {
    return 'Published'
  }

  if (Array.contains(tags, 'PublicationOfPreprintReviewWasRequested')) {
    return 'BeingPublished'
  }

  return 'NotRequested'
}

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getPublicationStatusOfAPreprintReview.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
