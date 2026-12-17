import { Array, Data, HashMap, Match, Option, Order, pipe, Result, Schema, Struct } from 'effect'
import type { LanguageCode } from 'iso-639-1'
import { type FieldId, FieldIdSchema } from '../../../types/field.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { Iso6391Schema } from '../../../types/iso639.ts'
import { getTopicField } from '../../../types/Topic.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  field: Schema.optional(FieldIdSchema),
  language: Schema.optional(Iso6391Schema),
  page: Schema.Int,
})

export type MatchingPrereviewId = Data.TaggedEnum<{
  PreprintReview: { readonly id: Uuid.Uuid | number }
  DatasetReview: { readonly id: Uuid.Uuid }
}>

export const MatchingPrereviewId = Data.taggedEnum<MatchingPrereviewId>()

export interface MatchingPrereviewIds {
  readonly currentPage: number
  readonly totalPages: number
  readonly ids: Array.NonEmptyReadonlyArray<MatchingPrereviewId>
}

export class PageNotFound extends Data.TaggedError('PageNotFound') {}

export type Result = Result.Result<MatchingPrereviewIds, PageNotFound>

const pageSize = 5

type PertinentEvent = Events.EventsForFilter<typeof filter>

const filter = Events.EventFilter({
  types: [
    'PreprintReviewImported',
    'PreprintReviewWasCategorized',
    'PreprintReviewWasRecategorized',
    'PreprintReviewWasPublished',
    'PreprintReviewWasWithdrawn',
    'PreprintReviewWithdrawalImported',
    'DatasetReviewWasPublished',
  ],
})

interface PreprintReview {
  readonly _tag: 'PreprintReview'
  readonly id: Uuid.Uuid | number
  readonly published: Temporal.Instant
  readonly language: LanguageCode
  readonly fields: ReadonlyArray<FieldId>
}

interface DatasetReview {
  readonly _tag: 'DatasetReview'
  readonly id: Uuid.Uuid
  readonly published: Temporal.Instant
}

type Review = PreprintReview | DatasetReview

interface Categories {
  readonly language: LanguageCode
  readonly fields: ReadonlyArray<FieldId>
}

interface State {
  readonly preprintReviews: HashMap.HashMap<Uuid.Uuid | number, PreprintReview>
  readonly categorizedPreprintReviews: HashMap.HashMap<Uuid.Uuid, Categories>
  readonly datasetReviews: HashMap.HashMap<Uuid.Uuid, DatasetReview>
  readonly newestFirst: ReadonlyArray<Review>
}

const toInstant = (published: Temporal.Instant | Temporal.PlainDate): Temporal.Instant =>
  published instanceof Temporal.Instant ? published : published.toZonedDateTime({ timeZone: 'UTC' }).toInstant()

const toPreprintReview = (event: Events.PreprintReviewImported): PreprintReview => ({
  _tag: 'PreprintReview',
  id: event.id,
  published: toInstant(event.published),
  language: event.language,
  fields: Array.dedupe(Array.map(event.topics, getTopicField)),
})

const toDatasetReview = (event: Events.DatasetReviewWasPublished): DatasetReview => ({
  _tag: 'DatasetReview',
  id: event.datasetReviewId,
  published: toInstant(event.publicationDate),
})

const updateStateWithPertinentEvent = (state: State, event: PertinentEvent): State =>
  Match.valueTags(event, {
    PreprintReviewImported: event => ({
      ...state,
      preprintReviews: HashMap.set(state.preprintReviews, event.id, toPreprintReview(event)),
    }),
    PreprintReviewWasCategorized: event => ({
      ...state,
      categorizedPreprintReviews: HashMap.set(state.categorizedPreprintReviews, event.preprintReviewId, {
        language: event.language,
        fields: Array.dedupe(Array.map(event.topics, getTopicField)),
      }),
    }),
    PreprintReviewWasRecategorized: event => {
      const recategorize = (categories: Categories): Categories => ({
        language: event.language ?? categories.language,
        fields: event.topics === undefined ? categories.fields : Array.dedupe(Array.map(event.topics, getTopicField)),
      })

      return {
        ...state,
        categorizedPreprintReviews: HashMap.modify(
          state.categorizedPreprintReviews,
          event.preprintReviewId,
          recategorize,
        ),
        preprintReviews: HashMap.modify(state.preprintReviews, event.preprintReviewId, review => ({
          ...review,
          ...recategorize(review),
        })),
      }
    },
    PreprintReviewWasPublished: event =>
      Option.match(HashMap.get(state.categorizedPreprintReviews, event.preprintReviewId), {
        onNone: () => state,
        onSome: categories => ({
          ...state,
          preprintReviews: HashMap.set(state.preprintReviews, event.preprintReviewId, {
            _tag: 'PreprintReview',
            id: event.preprintReviewId,
            published: event.publicationDate,
            ...categories,
          }),
        }),
      }),
    PreprintReviewWasWithdrawn: ({ preprintReviewId }) => ({
      ...state,
      preprintReviews: HashMap.remove(state.preprintReviews, preprintReviewId),
    }),
    PreprintReviewWithdrawalImported: event => ({
      ...state,
      preprintReviews: HashMap.remove(state.preprintReviews, event.preprintReviewId),
    }),
    DatasetReviewWasPublished: event => ({
      ...state,
      datasetReviews: HashMap.set(state.datasetReviews, event.datasetReviewId, toDatasetReview(event)),
    }),
  })

const sortNewestFirst = (state: State): State => ({
  ...state,
  newestFirst: pipe(
    Array.appendAll(HashMap.toValues(state.preprintReviews), HashMap.toValues(state.datasetReviews)),
    Array.sortWith(Struct.get('published'), Order.flip(Temporal.OrderInstant)),
  ),
})

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State => {
  const updatedState = Array.reduce(events, state, (currentState, event) => {
    if (!Events.matches(event, filter)) {
      return currentState
    }

    return updateStateWithPertinentEvent(currentState, event)
  })

  if (updatedState === state) {
    return state
  }

  return sortNewestFirst(updatedState)
}

const matches =
  (input: Input) =>
  (review: Review): boolean =>
    Match.valueTags(review, {
      PreprintReview: review =>
        (input.field === undefined || Array.contains(review.fields, input.field)) &&
        (input.language === undefined || review.language === input.language),
      DatasetReview: () => input.field === undefined && input.language === undefined,
    })

const toMatchingPrereviewId = (review: Review): MatchingPrereviewId =>
  Match.valueTags(review, {
    PreprintReview: ({ id }) => MatchingPrereviewId.PreprintReview({ id }),
    DatasetReview: ({ id }) => MatchingPrereviewId.DatasetReview({ id }),
  })

const query = (state: State, input: Input): Result => {
  const matching = Array.filter(state.newestFirst, matches(input))

  const totalPages = Math.ceil(matching.length / pageSize)

  return pipe(
    Array.take(Array.drop(matching, (input.page - 1) * pageSize), pageSize),
    Array.map(toMatchingPrereviewId),
    Result.liftPredicate(
      (ids): ids is Array.NonEmptyArray<MatchingPrereviewId> => input.page > 0 && Array.isArrayNonEmpty(ids),
      () => new PageNotFound(),
    ),
    Result.map(ids => ({ currentPage: input.page, totalPages, ids })),
  )
}

export const ListMatchingPrereviewIds = Queries.StatefulQuery({
  name: 'Prereviews.searchPrereviews.ListMatchingPrereviewIds',
  inputSchema: Input,
  initialState: {
    preprintReviews: HashMap.empty(),
    categorizedPreprintReviews: HashMap.empty(),
    datasetReviews: HashMap.empty(),
    newestFirst: [],
  } satisfies State,
  updateStateWithEvents,
  query,
})
