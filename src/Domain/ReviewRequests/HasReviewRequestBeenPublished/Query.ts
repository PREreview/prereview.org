import { Array, Match, Result, Schema, type Types } from 'effect'
import { OrcidId, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ reviewRequestId: Uuid.UuidSchema, requesterId: OrcidId.OrcidIdSchema })

export type Result = Result.Result<boolean, Errors.UnknownReviewRequest>

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'ReviewRequestByAPrereviewerWasImported',
      'ReviewRequestWasPublished',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

    const created = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag(
          'ReviewRequestForAPreprintWasStarted',
          'ReviewRequestForADatasetWasStarted',
          'ReviewRequestByAPrereviewerWasImported',
        ),
      ),
      () => new Errors.UnknownReviewRequest({}),
    )

    const requesterId = Match.valueTags(created, {
      ReviewRequestForAPreprintWasStarted: ({ requesterId }) => requesterId,
      ReviewRequestForADatasetWasStarted: ({ requesterId }) => requesterId,
      ReviewRequestByAPrereviewerWasImported: ({ requester }) => requester.orcidId,
    })

    if (
      !OrcidId.OrcidIdEquivalence(requesterId, input.requesterId) ||
      Array.some(filteredEvents, hasTag('ReviewRequestWasWithdrawn'))
    ) {
      return yield* Result.fail(new Errors.UnknownReviewRequest({}))
    }

    return Array.some(filteredEvents, hasTag('ReviewRequestByAPrereviewerWasImported', 'ReviewRequestWasPublished'))
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.hasReviewRequestBeenPublished.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
