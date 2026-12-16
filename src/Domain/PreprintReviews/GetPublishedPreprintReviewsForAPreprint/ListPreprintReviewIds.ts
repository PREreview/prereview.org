import { Array, flow, HashMap, HashSet, Option, Order, Result, Schema, Tuple } from 'effect'
import { Temporal } from '../../../types/index.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

export type Input = typeof Input.Type

const Input = Preprints.IndeterminatePreprintIdFromStringSchema

export type Result = ReadonlyArray<Uuid | number>

type ImportedEvent = Events.EventsForFilter<typeof importedFilter>

const importedFilter = Events.EventFilter({ types: ['PreprintReviewImported'] })

const uuidFilter = Events.EventFilter({ types: ['UnpublishedPreprintReviewImported', 'PreprintReviewWasPublished'] })

const withdrawnFilter = Events.EventFilter({
  types: ['PreprintReviewWasWithdrawn', 'PreprintReviewWithdrawalImported'],
})

interface State {
  readonly reviews: HashMap.HashMap<string, HashMap.HashMap<Uuid | number, Temporal.Instant>>
  readonly unpublished: HashMap.HashMap<Uuid, string>
  readonly withdrawn: HashSet.HashSet<Uuid | number>
}

const initialState: State = { reviews: HashMap.empty(), unpublished: HashMap.empty(), withdrawn: HashSet.empty() }

const toKey = Schema.encodeSync(Preprints.IndeterminatePreprintIdFromStringSchema)

const toInstant = (published: ImportedEvent['published']): Temporal.Instant =>
  published instanceof Temporal.Instant ? published : published.toZonedDateTime({ timeZone: 'UTC' }).toInstant()

const addReview = (
  reviews: State['reviews'],
  key: string,
  id: Uuid | number,
  published: Temporal.Instant,
): State['reviews'] =>
  HashMap.set(
    reviews,
    key,
    HashMap.set(
      Option.getOrElse(HashMap.get(reviews, key), () => HashMap.empty<Uuid | number, Temporal.Instant>()),
      id,
      published,
    ),
  )

const updateStateWithEvent = (state: State, event: Events.Event): State => {
  if (Events.matches(event, importedFilter)) {
    return { ...state, reviews: addReview(state.reviews, toKey(event.preprint), event.id, toInstant(event.published)) }
  }

  if (Events.matches(event, uuidFilter)) {
    if (event._tag === 'UnpublishedPreprintReviewImported') {
      return { ...state, unpublished: HashMap.set(state.unpublished, event.preprintReviewId, toKey(event.preprintId)) }
    }

    return Option.match(HashMap.get(state.unpublished, event.preprintReviewId), {
      onNone: () => state,
      onSome: key => ({
        ...state,
        reviews: addReview(state.reviews, key, event.preprintReviewId, event.publicationDate),
      }),
    })
  }

  if (Events.matches(event, withdrawnFilter)) {
    return { ...state, withdrawn: HashSet.add(state.withdrawn, event.preprintReviewId) }
  }

  return state
}

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  Array.reduce(events, state, updateStateWithEvent)

const query = (state: State, input: Input): Result =>
  Option.match(HashMap.get(state.reviews, toKey(input)), {
    onNone: Array.empty,
    onSome: reviews =>
      Array.filter(
        Array.map(
          Array.sortWith(Array.fromIterable(reviews), Tuple.get(1), Order.flip(Temporal.OrderInstant)),
          Tuple.get(0),
        ),
        id => !HashSet.has(state.withdrawn, id),
      ),
  })

export const ListPreprintReviewIds = Queries.StatefulQuery({
  name: 'PreprintReviews.getPublishedPreprintReviewsForAPreprint.ListPreprintReviewIds',
  inputSchema: Input,
  initialState,
  updateStateWithEvents,
  query: flow(query, Result.succeed),
})
