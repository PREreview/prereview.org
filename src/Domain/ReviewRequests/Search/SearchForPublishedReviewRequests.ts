import { Array, Boolean, Data, Equal, HashMap, Match, Option, Order, Result, Schema, Struct } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import { getRegistrant, type Registrant } from '../../../types/Doi.ts'
import { type FieldId, FieldIdSchema } from '../../../types/field.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { Iso6391Schema } from '../../../types/iso639.ts'
import { getTopicField, type TopicId } from '../../../types/Topic.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export interface PageOfListedReviewRequests {
  readonly currentPage: number
  readonly totalPages: number
  readonly field?: FieldId
  readonly language?: LanguageCode
  readonly doiRegistrants?: Array.NonEmptyReadonlyArray<Registrant<Preprints.IndeterminatePreprintIdWithDoi['value']>>
  readonly reviewRequests: Array.NonEmptyReadonlyArray<ListedReviewRequest>
}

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

const Input = Schema.Struct({
  field: Schema.optional(FieldIdSchema),
  language: Schema.optional(Iso6391Schema),
  page: Schema.Int,
  doiRegistrants: Schema.optional(Schema.NonEmptyArray(Preprints.PreprintDoiRegistrantSchema)),
})

export type Result = Result.Result<PageOfListedReviewRequests, Errors.NoReviewRequestsFound>

const eventTypes = [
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
] as const

type PertinentEvent = Events.EventSubset<typeof eventTypes>

const filter = Events.EventFilter({ types: eventTypes })

type Subject =
  | { readonly _tag: 'Preprint'; readonly preprintId: Preprints.IndeterminatePreprintId }
  | { readonly _tag: 'Dataset'; readonly datasetId: Datasets.DatasetId }

interface PublishedReviewRequest {
  published: Temporal.Instant
  fields: ReadonlyArray<FieldId>
  language: LanguageCode | undefined
  subject: Subject
  topics: ReadonlyArray<TopicId>
}

interface UnpublishedReviewRequest {
  published: undefined
  fields: ReadonlyArray<FieldId>
  language: LanguageCode | undefined
  subject: Subject
  topics: ReadonlyArray<TopicId>
}

interface State {
  readonly reviewRequests: HashMap.HashMap<Uuid.Uuid, PublishedReviewRequest | UnpublishedReviewRequest>
  readonly mostRecentReviewRequestsBySubject: HashMap.HashMap<string, PublishedReviewRequest & { id: Uuid.Uuid }>
}

const initialState: State = { reviewRequests: HashMap.empty(), mostRecentReviewRequestsBySubject: HashMap.empty() }

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State => {
  const reviewRequestsToRebuild = new Set<Uuid.Uuid>()

  const reviewRequests = HashMap.mutate(state.reviewRequests, mutableReviewRequests =>
    Array.reduce(events, mutableReviewRequests, (currentReviewRequests, event) => {
      if (!Events.matches(event, filter)) {
        return currentReviewRequests
      }

      reviewRequestsToRebuild.add(event.reviewRequestId)

      return updateReviewRequestStateWithPertinentEvent(currentReviewRequests, event)
    }),
  )

  const mostRecentReviewRequestsBySubject = HashMap.mutate(
    state.mostRecentReviewRequestsBySubject,
    mutableMostRecentReviewRequestsBySubject =>
      Array.reduce(
        reviewRequestsToRebuild,
        mutableMostRecentReviewRequestsBySubject,
        (currentMostRecentReviewRequestsBySubject, reviewRequestId) => {
          const reviewRequest = Option.getOrUndefined(HashMap.get(reviewRequests, reviewRequestId))

          if (!reviewRequest?.published) {
            return currentMostRecentReviewRequestsBySubject
          }

          const subject = subjectToString(reviewRequest.subject)

          const currentMostRecentReviewRequest = HashMap.get(currentMostRecentReviewRequestsBySubject, subject)

          return Option.match(currentMostRecentReviewRequest, {
            onNone: () =>
              HashMap.set(currentMostRecentReviewRequestsBySubject, subject, {
                ...reviewRequest,
                id: reviewRequestId,
              }),
            onSome: currentMostRecentReviewRequest => {
              if (
                Order.isGreaterThan(Temporal.OrderInstant)(
                  currentMostRecentReviewRequest.published,
                  reviewRequest.published,
                )
              ) {
                return currentMostRecentReviewRequestsBySubject
              }

              return HashMap.set(currentMostRecentReviewRequestsBySubject, subject, {
                ...reviewRequest,
                id: reviewRequestId,
              })
            },
          })
        },
      ),
  )

  return { reviewRequests, mostRecentReviewRequestsBySubject }
}

const sortedByState = new WeakMap<State, ReadonlyArray<PublishedReviewRequest & { id: Uuid.Uuid }>>()

const mostRecentFirst = (state: State): ReadonlyArray<PublishedReviewRequest & { id: Uuid.Uuid }> => {
  const cached = sortedByState.get(state)

  if (cached !== undefined) {
    return cached
  }

  const sorted = Array.reverse(
    Array.sortWith(
      HashMap.values(state.mostRecentReviewRequestsBySubject),
      Struct.get('published'),
      Temporal.OrderInstant,
    ),
  )

  sortedByState.set(state, sorted)

  return sorted
}

const preprintIdToString: (preprintId: Preprints.IndeterminatePreprintId) => string = Schema.encodeSync(
  Preprints.IndeterminatePreprintIdFromStringSchema,
)

const datasetIdToString: (datasetId: Datasets.DatasetId) => string = Schema.encodeSync(Datasets.DatasetIdFromString)

const subjectToString = (subject: Subject): string =>
  Match.valueTags(subject, {
    Preprint: ({ preprintId }) => preprintIdToString(preprintId),
    Dataset: ({ datasetId }) => datasetIdToString(datasetId),
  })

const updateReviewRequestStateWithPertinentEvent = (
  map: State['reviewRequests'],
  event: PertinentEvent,
): State['reviewRequests'] =>
  Match.valueTags(event, {
    ReviewRequestForAPreprintWasStarted: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: undefined,
        topics: [],
        fields: [],
        language: undefined,
        subject: { _tag: 'Preprint', preprintId: event.preprintId },
      }),
    ReviewRequestForADatasetWasStarted: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: undefined,
        topics: [],
        fields: [],
        language: undefined,
        subject: { _tag: 'Dataset', datasetId: event.datasetId },
      }),
    ReviewRequestWasPublished: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        published: event.publishedAt,
      })),
    ReviewRequestForAPreprintWasReceived: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: undefined,
        topics: [],
        fields: [],
        language: undefined,
        subject: { _tag: 'Preprint', preprintId: event.preprintId },
      }),
    ReviewRequestSubjectWasRecognized: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: undefined,
        topics: [],
        fields: [],
        language: undefined,
        subject: Match.value(event.subject).pipe(
          Match.discriminatorsExhaustive('type')({
            preprint: ({ id }): Subject => ({ _tag: 'Preprint', preprintId: id }),
            dataset: ({ id }): Subject => ({ _tag: 'Dataset', datasetId: id }),
          }),
        ),
      }),
    ReviewRequestWasAccepted: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        published: event.acceptedAt,
      })),
    ReviewRequestWasWithdrawn: event => HashMap.remove(map, event.reviewRequestId),
    ReviewRequestByAPrereviewerWasImported: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: event.publishedAt,
        topics: [],
        fields: [],
        language: undefined,
        subject: { _tag: 'Preprint', preprintId: event.preprintId },
      }),
    ReviewRequestFromAPreprintServerWasImported: event =>
      HashMap.set(map, event.reviewRequestId, {
        published: event.publishedAt,
        topics: [],
        fields: [],
        language: undefined,
        subject: { _tag: 'Preprint', preprintId: event.preprintId },
      }),
    ReviewRequestWasCategorized: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        topics: event.topics,
        fields: Array.map(event.topics, getTopicField),
        language: event.language,
      })),
    ReviewRequestWasRecategorized: event =>
      HashMap.modify(map, event.reviewRequestId, review => ({
        ...review,
        language: event.language ?? review.language,
      })),
  })

const query = (state: State, input: Input): Result =>
  Result.gen(function* () {
    const sortedLatestReviewRequestForEachSubject = Array.filter(mostRecentFirst(state), reviewRequest =>
      Boolean.every([
        input.language === undefined || Equal.equals(reviewRequest.language, input.language),
        input.field === undefined || Array.contains(reviewRequest.fields, input.field),
        input.doiRegistrants === undefined ||
          (reviewRequest.subject._tag === 'Preprint' &&
            typeof reviewRequest.subject.preprintId.value === 'string' &&
            Array.contains(input.doiRegistrants, getRegistrant(reviewRequest.subject.preprintId.value))),
      ]),
    )

    const pagesOfLatestReviewRequestForEachSubject = Array.chunksOf(sortedLatestReviewRequestForEachSubject, 5)

    const pageOfLatestReviewRequestForEachSubject = yield* Result.fromOption(
      Array.get(pagesOfLatestReviewRequestForEachSubject, input.page - 1),
      () => new Errors.NoReviewRequestsFound({}),
    )

    return {
      currentPage: input.page,
      totalPages: pagesOfLatestReviewRequestForEachSubject.length,
      field: input.field,
      language: input.language,
      doiRegistrants: input.doiRegistrants,
      reviewRequests: Array.map(pageOfLatestReviewRequestForEachSubject, ({ id, published, topics, subject }) =>
        Match.valueTags(subject, {
          Preprint: ({ preprintId }) =>
            ListedReviewRequest.PreprintReviewRequest({ id, published, topics, preprintId }),
          Dataset: ({ datasetId }) => ListedReviewRequest.DatasetReviewRequest({ id, published, topics, datasetId }),
        }),
      ),
    }
  })

export const SearchForPublishedReviewRequests = Queries.StatefulQuery({
  name: 'ReviewRequests.search.SearchForPublishedReviewRequests',
  inputSchema: Input,
  initialState,
  updateStateWithEvents,
  query,
})
