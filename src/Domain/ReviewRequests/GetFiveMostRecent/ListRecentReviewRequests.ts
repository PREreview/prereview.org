import { Array, Data, Equal, type Equivalence, flow, HashMap, Match, Order, pipe, Result, Struct } from 'effect'
import { Temporal, type Uuid } from '../../../types/index.ts'
import type { TopicId } from '../../../types/Topic.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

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

export type Result = ReadonlyArray<ListedReviewRequest>

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForAPreprintWasStarted',
    'ReviewRequestForADatasetWasStarted',
    'ReviewRequestWasPublished',
    'ReviewRequestForAPreprintWasReceived',
    'ReviewRequestSubjectWasRecognized',
    'ReviewRequestWasAccepted',
    'ReviewRequestWasWithdrawn',
    'ReviewRequestByAPrereviewerWasImported',
    'ReviewRequestFromAPreprintServerWasImported',
    'ReviewRequestWasCategorized',
    'ReviewRequestWasRecategorized',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

type ReviewRequest =
  | {
      readonly _tag: 'PreprintReviewRequest'
      readonly preprintId: Preprints.IndeterminatePreprintId
      readonly published?: Temporal.Instant
      readonly topics: ReadonlyArray<TopicId>
    }
  | {
      readonly _tag: 'DatasetReviewRequest'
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
        preprintId: event.preprintId,
        topics: [],
      }),
    ReviewRequestForADatasetWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'DatasetReviewRequest',
        datasetId: event.datasetId,
        topics: [],
      }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: event.publishedAt })),
    ReviewRequestForAPreprintWasReceived: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'PreprintReviewRequest',
        preprintId: event.preprintId,
        topics: [],
      }),
    ReviewRequestSubjectWasRecognized: event =>
      HashMap.set(
        state,
        event.reviewRequestId,
        Match.value(event.subject).pipe(
          Match.discriminatorsExhaustive('type')({
            preprint: ({ id }): ReviewRequest => ({ _tag: 'PreprintReviewRequest', preprintId: id, topics: [] }),
            dataset: ({ id }): ReviewRequest => ({ _tag: 'DatasetReviewRequest', datasetId: id, topics: [] }),
          }),
        ),
      ),
    ReviewRequestWasAccepted: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: event.acceptedAt })),
    ReviewRequestWasWithdrawn: event => HashMap.remove(state, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'PreprintReviewRequest',
        preprintId: event.preprintId,
        published: event.publishedAt,
        topics: [],
      }),
    ReviewRequestFromAPreprintServerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        _tag: 'PreprintReviewRequest',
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

const isSameSubject: Equivalence.Equivalence<ReviewRequest> = (self, that) =>
  Match.valueTags(self, {
    PreprintReviewRequest: self =>
      that._tag === 'PreprintReviewRequest' && Preprints.PreprintIdEquivalence(self.preprintId, that.preprintId),
    DatasetReviewRequest: self => that._tag === 'DatasetReviewRequest' && Equal.equals(self.datasetId, that.datasetId),
  })

type PublishedReviewRequest = ReviewRequest & { readonly id: Uuid.Uuid; readonly published: Temporal.Instant }

const MostRecentFirst: Order.Order<PublishedReviewRequest> = Order.flip(
  Order.mapInput(Temporal.OrderInstant, Struct.get('published')),
)

const query = (state: State): Result =>
  pipe(
    Array.reduce(state, Array.empty<PublishedReviewRequest>(), (mostRecent, [id, request]) => {
      const published = request.published

      if (published === undefined) {
        return mostRecent
      }

      const leastRecent = mostRecent[4]

      if (leastRecent !== undefined && Temporal.OrderInstant(published, leastRecent.published) <= 0) {
        return mostRecent
      }

      const reviewRequest = { ...request, id, published }

      const [sameSubject, otherSubjects] = Array.partition(mostRecent, other =>
        isSameSubject(other, reviewRequest) ? Result.succeed(other) : Result.fail(other),
      )

      if (Array.some(sameSubject, other => !Order.isLessThan(MostRecentFirst)(reviewRequest, other))) {
        return mostRecent
      }

      return Array.take(Array.sort(Array.append(otherSubjects, reviewRequest), MostRecentFirst), 5)
    }),
    Array.map(request =>
      Match.valueTags(request, {
        PreprintReviewRequest: ({ id, published, preprintId, topics }) =>
          ListedReviewRequest.PreprintReviewRequest({ id, published, topics, preprintId }),
        DatasetReviewRequest: ({ id, published, datasetId, topics }) =>
          ListedReviewRequest.DatasetReviewRequest({ id, published, topics, datasetId }),
      }),
    ),
  )

export const ListRecentReviewRequests = Queries.StatefulQuery({
  name: 'ReviewRequests.getFiveMostRecent.ListRecentReviewRequests',
  initialState: HashMap.empty<Uuid.Uuid, ReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
