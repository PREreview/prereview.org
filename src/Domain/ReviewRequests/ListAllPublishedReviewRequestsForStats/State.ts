import { Array, HashMap, Match } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import type { DomainId } from '../../../types/domain.ts'
import type { FieldId } from '../../../types/field.ts'
import type { OrcidId, Temporal, Uuid } from '../../../types/index.ts'
import type { SubfieldId } from '../../../types/subfield.ts'
import { getTopicDomain, getTopicField, getTopicSubfield, type TopicId } from '../../../types/Topic.ts'
import * as Events from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'

const eventTypes = [
  'ReviewRequestForAPreprintWasStarted',
  'ReviewRequestWasPublished',
  'ReviewRequestForAPreprintWasReceived',
  'ReviewRequestSubjectWasRecognized',
  'ReviewRequestWasAccepted',
  'ReviewRequestWasWithdrawn',
  'ReviewRequestByAPrereviewerWasImported',
  'ReviewRequestFromAPreprintServerWasImported',
  'ReviewRequestWasCategorized',
  'ReviewRequestWasRecategorized',
] as const

type PertinentEvent = Events.EventSubset<typeof eventTypes>

const filter = Events.EventFilter({ types: eventTypes })

interface PublishedReviewRequest {
  _tag: 'PublishedReviewRequest'
  published: Temporal.Instant
  fields: ReadonlyArray<FieldId>
  topics: ReadonlyArray<TopicId>
  subfields: ReadonlyArray<SubfieldId>
  domains: ReadonlyArray<DomainId>
  language: LanguageCode | undefined
  preprintId: Preprints.IndeterminatePreprintId
  requesterId: OrcidId.OrcidId | undefined
}

interface ReviewRequestPendingPublication {
  _tag: 'ReviewRequestPendingPublication'
  fields: ReadonlyArray<FieldId>
  topics: ReadonlyArray<TopicId>
  subfields: ReadonlyArray<SubfieldId>
  domains: ReadonlyArray<DomainId>
  language: LanguageCode | undefined
  preprintId: Preprints.IndeterminatePreprintId
  requesterId: OrcidId.OrcidId | undefined
}

type ReviewRequest = PublishedReviewRequest | ReviewRequestPendingPublication

export type State = HashMap.HashMap<Uuid.Uuid, ReviewRequest>

const updateStateWithPertinentEvent = (map: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: event =>
      HashMap.set(map, event.reviewRequestId, {
        _tag: 'ReviewRequestPendingPublication',
        fields: [],
        subfields: [],
        domains: [],
        topics: [],
        language: undefined,
        preprintId: event.preprintId,
        requesterId: event.requesterId,
      }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(
        map,
        event.reviewRequestId,
        review =>
          ({
            ...review,
            _tag: 'PublishedReviewRequest',
            published: event.publishedAt,
          }) satisfies PublishedReviewRequest,
      ),
    ReviewRequestForAPreprintWasReceived: event =>
      HashMap.set(map, event.reviewRequestId, {
        _tag: 'ReviewRequestPendingPublication',
        fields: [],
        subfields: [],
        domains: [],
        topics: [],
        language: undefined,
        preprintId: event.preprintId,
        requesterId: undefined,
      }),
    ReviewRequestSubjectWasRecognized: event =>
      Match.value(event.subject).pipe(
        Match.discriminatorsExhaustive('type')({
          preprint: ({ id }) =>
            HashMap.set(map, event.reviewRequestId, {
              _tag: 'ReviewRequestPendingPublication',
              fields: [],
              subfields: [],
              domains: [],
              topics: [],
              language: undefined,
              preprintId: id,
              requesterId: undefined,
            }),
          dataset: () => map,
        }),
      ),
    ReviewRequestWasAccepted: event =>
      HashMap.modify(
        map,
        event.reviewRequestId,
        review =>
          ({
            ...review,
            _tag: 'PublishedReviewRequest',
            published: event.acceptedAt,
          }) satisfies PublishedReviewRequest,
      ),
    ReviewRequestWasWithdrawn: event => HashMap.remove(map, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(map, event.reviewRequestId, {
        _tag: 'PublishedReviewRequest',
        published: event.publishedAt,
        fields: [],
        subfields: [],
        domains: [],
        topics: [],
        language: undefined,
        preprintId: event.preprintId,
        requesterId: event.requester.orcidId,
      }),
    ReviewRequestFromAPreprintServerWasImported: event =>
      HashMap.set(map, event.reviewRequestId, {
        _tag: 'PublishedReviewRequest',
        published: event.publishedAt,
        fields: [],
        subfields: [],
        domains: [],
        topics: [],
        language: undefined,
        preprintId: event.preprintId,
        requesterId: undefined,
      }),
    ReviewRequestWasCategorized: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        fields: Array.dedupe(Array.map(event.topics, getTopicField)),
        subfields: Array.dedupe(Array.map(event.topics, getTopicSubfield)),
        domains: Array.dedupe(Array.map(event.topics, getTopicDomain)),
        language: event.language,
        topics: event.topics,
      })),
    ReviewRequestWasRecategorized: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        language: event.language ?? review.language,
        topics: event.topics ?? review.topics,
      })),
  })

export const initialState: State = HashMap.empty()

export const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(events, mutableState, (currentState, event) => {
      if (!Events.matches(event, filter)) {
        return currentState
      }

      return updateStateWithPertinentEvent(currentState, event)
    }),
  )
