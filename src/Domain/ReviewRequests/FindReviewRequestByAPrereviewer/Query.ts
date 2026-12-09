import { Array, Equal, flow, HashMap, Match, Option, Result, Schema } from 'effect'
import { OrcidId, type Uuid } from '../../../types/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

type Subject = Preprints.IndeterminatePreprintId | Datasets.DatasetId

export interface Input {
  readonly requesterId: OrcidId.OrcidId
  readonly subject: Subject
}

export type Result = Option.Option<FoundReviewRequest>

export type FoundReviewRequest =
  | { readonly _tag: 'PublishedReviewRequest'; readonly id: Uuid.Uuid }
  | { readonly _tag: 'ReviewRequestPendingPublication'; readonly id: Uuid.Uuid }

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForAPreprintWasStarted',
    'ReviewRequestForADatasetWasStarted',
    'ReviewRequestWasPublished',
    'ReviewRequestWasWithdrawn',
    'ReviewRequestByAPrereviewerWasImported',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

interface ReviewRequest {
  readonly requesterId: OrcidId.OrcidId
  readonly subject: Subject
  readonly published: boolean
}

type State = HashMap.HashMap<Uuid.Uuid, ReviewRequest>

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, {
        requesterId: event.requesterId,
        subject: event.preprintId,
        published: false,
      }),
    ReviewRequestForADatasetWasStarted: event =>
      HashMap.set(state, event.reviewRequestId, {
        requesterId: event.requesterId,
        subject: event.datasetId,
        published: false,
      }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(state, event.reviewRequestId, request => ({ ...request, published: true })),
    ReviewRequestWasWithdrawn: event => HashMap.remove(state, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(state, event.reviewRequestId, {
        requesterId: event.requester.orcidId,
        subject: event.preprintId,
        published: true,
      }),
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(Array.filter(events, Events.matches(filter)), mutableState, updateStateWithPertinentEvent),
  )

const isDatasetId = Schema.is(Datasets.DatasetId)

const isPreprintId = Schema.is(Preprints.IndeterminatePreprintId)

const isSameSubject = (self: Subject, that: Subject): boolean =>
  Match.value(self).pipe(
    Match.when(isDatasetId, self => isDatasetId(that) && Equal.equals(self, that)),
    Match.when(isPreprintId, self => isPreprintId(that) && Preprints.PreprintIdEquivalence(self, that)),
    Match.exhaustive,
  )

const query = (state: State, input: Input): Result =>
  Option.map(
    HashMap.findFirst(
      state,
      request =>
        isSameSubject(request.subject, input.subject) &&
        OrcidId.OrcidIdEquivalence(request.requesterId, input.requesterId),
    ),
    ([id, request]): FoundReviewRequest =>
      request.published ? { _tag: 'PublishedReviewRequest', id } : { _tag: 'ReviewRequestPendingPublication', id },
  )

export const Query = Queries.StatefulQuery({
  name: 'ReviewRequests.findReviewRequestByAPrereviewer.Query',
  initialState: HashMap.empty<Uuid.Uuid, ReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
