import { Array, Equal, flow, HashMap, Match, Result, Schema } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ datasetId: Datasets.DatasetIdFromString })

export type Result = boolean

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForADatasetWasStarted',
    'ReviewRequestSubjectWasRecognized',
    'ReviewRequestWasPublished',
    'ReviewRequestWasAccepted',
    'ReviewRequestWasWithdrawn',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

interface DatasetReviewRequest {
  readonly datasetId: Datasets.DatasetId
  readonly published: boolean
}

type State = HashMap.HashMap<Uuid.Uuid, DatasetReviewRequest>

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForADatasetWasStarted: started =>
      HashMap.set(state, started.reviewRequestId, { datasetId: started.datasetId, published: false }),
    ReviewRequestSubjectWasRecognized: recognized =>
      Match.value(recognized.subject).pipe(
        Match.discriminatorsExhaustive('type')({
          dataset: subject =>
            HashMap.set(state, recognized.reviewRequestId, { datasetId: subject.id, published: false }),
          preprint: () => state,
        }),
      ),
    ReviewRequestWasPublished: published =>
      HashMap.modify(state, published.reviewRequestId, reviewRequest => ({ ...reviewRequest, published: true })),
    ReviewRequestWasAccepted: accepted =>
      HashMap.modify(state, accepted.reviewRequestId, reviewRequest => ({ ...reviewRequest, published: true })),
    ReviewRequestWasWithdrawn: withdrawn => HashMap.remove(state, withdrawn.reviewRequestId),
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(Array.filter(events, Events.matches(filter)), mutableState, updateStateWithPertinentEvent),
  )

const query = (state: State, input: Input): Result =>
  HashMap.some(
    state,
    reviewRequest => reviewRequest.published && Equal.equals(reviewRequest.datasetId, input.datasetId),
  )

export const Query = Queries.StatefulQuery({
  name: 'ReviewRequests.doesADatasetHaveAReviewRequest.Query',
  inputSchema: Input,
  initialState: HashMap.empty<Uuid.Uuid, DatasetReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
