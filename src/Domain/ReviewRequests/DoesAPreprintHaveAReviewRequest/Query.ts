import { Array, flow, HashMap, Match, Result, Schema } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({ preprintId: Preprints.IndeterminatePreprintIdFromStringSchema })

export type Result = boolean

const filter = Events.EventFilter({
  types: [
    'ReviewRequestForAPreprintWasStarted',
    'ReviewRequestForAPreprintWasReceived',
    'ReviewRequestSubjectWasRecognized',
    'ReviewRequestWasPublished',
    'ReviewRequestWasAccepted',
    'ReviewRequestWasWithdrawn',
    'ReviewRequestByAPrereviewerWasImported',
    'ReviewRequestFromAPreprintServerWasImported',
  ],
})

type PertinentEvent = Events.EventsForFilter<typeof filter>

interface PreprintReviewRequest {
  readonly preprintId: Preprints.IndeterminatePreprintId
  readonly published: boolean
}

type State = HashMap.HashMap<Uuid.Uuid, PreprintReviewRequest>

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: started =>
      HashMap.set(state, started.reviewRequestId, { preprintId: started.preprintId, published: false }),
    ReviewRequestForAPreprintWasReceived: received =>
      HashMap.set(state, received.reviewRequestId, { preprintId: received.preprintId, published: false }),
    ReviewRequestSubjectWasRecognized: recognized =>
      Match.value(recognized.subject).pipe(
        Match.discriminatorsExhaustive('type')({
          preprint: subject =>
            HashMap.set(state, recognized.reviewRequestId, { preprintId: subject.id, published: false }),
          dataset: () => state,
        }),
      ),
    ReviewRequestWasPublished: published =>
      HashMap.modify(state, published.reviewRequestId, reviewRequest => ({ ...reviewRequest, published: true })),
    ReviewRequestWasAccepted: accepted =>
      HashMap.modify(state, accepted.reviewRequestId, reviewRequest => ({ ...reviewRequest, published: true })),
    ReviewRequestWasWithdrawn: withdrawn => HashMap.remove(state, withdrawn.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: imported =>
      HashMap.set(state, imported.reviewRequestId, { preprintId: imported.preprintId, published: true }),
    ReviewRequestFromAPreprintServerWasImported: imported =>
      HashMap.set(state, imported.reviewRequestId, { preprintId: imported.preprintId, published: true }),
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(Array.filter(events, Events.matches(filter)), mutableState, updateStateWithPertinentEvent),
  )

const query = (state: State, input: Input): Result =>
  HashMap.some(
    state,
    reviewRequest =>
      reviewRequest.published && Preprints.PreprintIdEquivalence(reviewRequest.preprintId, input.preprintId),
  )

export const Query = Queries.StatefulQuery({
  name: 'ReviewRequests.doesAPreprintHaveAReviewRequest.Query',
  inputSchema: Input,
  initialState: HashMap.empty<Uuid.Uuid, PreprintReviewRequest>(),
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
