import { Array, Equivalence, flow, HashMap, Match, Result, Struct } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import type { TopicId } from '../../../types/Topic.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

export interface ListedReviewRequest {
  readonly id: Uuid.Uuid
  readonly published: Temporal.Instant
  readonly topics: ReadonlyArray<TopicId>
  readonly preprintId: Preprints.IndeterminatePreprintId
}

export type Result = ReadonlyArray<ListedReviewRequest>

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForAPreprintWasStarted',
    'ReviewRequestWasPublished',
    'ReviewRequestForAPreprintWasReceived',
    'ReviewRequestWasAccepted',
    'ReviewRequestWasWithdrawn',
    'ReviewRequestByAPrereviewerWasImported',
    'ReviewRequestFromAPreprintServerWasImported',
    'ReviewRequestWasCategorized',
    'ReviewRequestWasRecategorized',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

interface ReviewRequest {
  readonly preprintId: Preprints.IndeterminatePreprintId
  readonly published?: Temporal.Instant
  readonly topics: ReadonlyArray<TopicId>
}

type State = HashMap.HashMap<Uuid.Uuid, ReviewRequest>

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, { preprintId: event.preprintId, topics: [] }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: event.publishedAt })),
    ReviewRequestForAPreprintWasReceived: event =>
      HashMap.set(state, event.reviewRequestId, { preprintId: event.preprintId, topics: [] }),
    ReviewRequestWasAccepted: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: event.acceptedAt })),
    ReviewRequestWasWithdrawn: event => HashMap.remove(state, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        preprintId: event.preprintId,
        published: event.publishedAt,
        topics: [],
      }),
    ReviewRequestFromAPreprintServerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        preprintId: event.preprintId,
        published: event.publishedAt,
        topics: [],
      }),
    ReviewRequestWasCategorized: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, topics: event.topics })),
    ReviewRequestWasRecategorized: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, topics: event.topics ?? request.topics })),
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(Array.filter(events, Events.matches(filter)), mutableState, updateStateWithPertinentEvent),
  )

const query = (state: State): Result => {
  const publishedReviewRequests = Array.filterMap(Array.fromIterable(state), ([id, { published, ...request }]) =>
    published === undefined ? Result.failVoid : Result.succeed({ ...request, id, published }),
  )

  const sortedReviewRequests = Array.reverse(
    Array.sortWith(publishedReviewRequests, Struct.get('published'), Temporal.OrderInstant),
  )

  const seenPreprintIds = Array.empty<Preprints.IndeterminatePreprintId>()

  return Array.dedupeWith(
    Array.takeWhile(sortedReviewRequests, reviewRequest => {
      if (Array.length(seenPreprintIds) >= 5) {
        return false
      }

      if (!Array.containsWith(Preprints.PreprintIdEquivalence)(seenPreprintIds, reviewRequest.preprintId)) {
        seenPreprintIds.push(reviewRequest.preprintId)
      }

      return true
    }),
    Equivalence.mapInput(Preprints.PreprintIdEquivalence, Struct.get('preprintId')),
  )
}

export const ListRecentReviewRequests = Queries.StatefulQuery({
  name: 'ReviewRequests.getFiveMostRecent.ListRecentReviewRequests',
  initialState: HashMap.empty<Uuid.Uuid, ReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
