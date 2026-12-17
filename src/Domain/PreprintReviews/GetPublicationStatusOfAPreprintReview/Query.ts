import { Array, Data, Option, Result } from 'effect'
import type { OrcidId } from '../../../types/index.ts'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = Uuid

export interface PublicationStatus {
  readonly authorId: OrcidId.OrcidId
  readonly status:
    | { readonly _tag: 'NotRequested' }
    | { readonly _tag: 'BeingPublished'; readonly requestedAt: Temporal.Instant }
    | { readonly _tag: 'Published' }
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
  if (Array.some(events, event => event._tag === 'PreprintReviewWasPublished')) {
    return { _tag: 'Published' }
  }

  const requested = Array.findLast(events, event => event._tag === 'PublicationOfPreprintReviewWasRequested')

  if (Option.isSome(requested)) {
    return { _tag: 'BeingPublished', requestedAt: requested.value.requestedAt }
  }

  return { _tag: 'NotRequested' }
}

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getPublicationStatusOfAPreprintReview.Query',
  inputSchema: UuidSchema,
  createFilter,
  query,
})
