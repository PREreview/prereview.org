import { Array, Data, flow, HashMap, Match, Order, Result, Schema, Struct } from 'effect'
import { OrcidId, Temporal, type Uuid } from '../../../types/index.ts'
import type { TopicId } from '../../../types/Topic.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'

export type ListedReviewRequest = Data.TaggedEnum<{
  PreprintReviewRequest: {
    readonly id: Uuid.Uuid
    readonly published: Temporal.Instant
    readonly topics: ReadonlyArray<TopicId>
    readonly preprintId: Preprints.IndeterminatePreprintId
  }
  DatasetReviewRequest: {
    readonly id: Uuid.Uuid
    readonly published: Temporal.Instant
    readonly topics: ReadonlyArray<TopicId>
    readonly datasetId: Datasets.DatasetId
  }
}>

export const ListedReviewRequest = Data.taggedEnum<ListedReviewRequest>()

export type Input = typeof Input.Type

const Input = Schema.Struct({ requesterId: OrcidId.OrcidIdSchema })

export type Result = ReadonlyArray<ListedReviewRequest>

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForAPreprintWasStarted',
    'ReviewRequestForADatasetWasStarted',
    'ReviewRequestWasPublished',
    'ReviewRequestWasWithdrawn',
    'ReviewRequestByAPrereviewerWasImported',
    'ReviewRequestWasCategorized',
    'ReviewRequestWasRecategorized',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

type ReviewRequest =
  | {
      readonly _tag: 'PreprintReviewRequest'
      readonly requesterId: OrcidId.OrcidId
      readonly preprintId: Preprints.IndeterminatePreprintId
      readonly published?: Temporal.Instant
      readonly topics: ReadonlyArray<TopicId>
    }
  | {
      readonly _tag: 'DatasetReviewRequest'
      readonly requesterId: OrcidId.OrcidId
      readonly datasetId: Datasets.DatasetId
      readonly published?: Temporal.Instant
      readonly topics: ReadonlyArray<TopicId>
    }

type State = HashMap.HashMap<Uuid.Uuid, ReviewRequest>

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'PreprintReviewRequest',
        requesterId: event.requesterId,
        preprintId: event.preprintId,
        topics: [],
      }),
    ReviewRequestForADatasetWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'DatasetReviewRequest',
        requesterId: event.requesterId,
        datasetId: event.datasetId,
        topics: [],
      }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: event.publishedAt })),
    ReviewRequestWasWithdrawn: event => HashMap.remove(state, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'PreprintReviewRequest',
        requesterId: event.requester.orcidId,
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

const query = (state: State, input: Input): Result =>
  Array.sortWith(
    Array.filterMap(Array.fromIterable(state), ([id, request]) => {
      const published = request.published

      if (published === undefined || !OrcidId.OrcidIdEquivalence(request.requesterId, input.requesterId)) {
        return Result.failVoid
      }

      return Result.succeed(
        Match.valueTags(request, {
          PreprintReviewRequest: ({ preprintId, topics }) =>
            ListedReviewRequest.PreprintReviewRequest({ id, published, topics, preprintId }),
          DatasetReviewRequest: ({ datasetId, topics }) =>
            ListedReviewRequest.DatasetReviewRequest({ id, published, topics, datasetId }),
        }),
      )
    }),
    Struct.get('published'),
    Order.flip(Temporal.OrderInstant),
  )

export const ListPublishedReviewRequests = Queries.StatefulQuery({
  name: 'ReviewRequests.listForPrereviewer.ListPublishedReviewRequests',
  inputSchema: Input,
  initialState: HashMap.empty<Uuid.Uuid, ReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
