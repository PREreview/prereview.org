import { Array, flow, HashMap, HashSet, Option, Order, Result, Schema, Tuple } from 'effect'
import { Temporal } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'

export type Input = typeof Input.Type

const Input = Preprints.IndeterminatePreprintIdFromStringSchema

export type Result = ReadonlyArray<number>

type ImportedEvent = Events.EventsForFilter<typeof importedFilter>

const importedFilter = Events.EventFilter({ types: ['PreprintReviewImported'] })

const withdrawnFilter = Events.EventFilter({
  types: ['PreprintReviewWasWithdrawn', 'PreprintReviewWithdrawalImported'],
})

interface State {
  readonly reviews: HashMap.HashMap<string, HashMap.HashMap<number, Temporal.Instant>>
  readonly withdrawn: HashSet.HashSet<number>
}

const initialState: State = { reviews: HashMap.empty(), withdrawn: HashSet.empty() }

const toKey = Schema.encodeSync(Preprints.IndeterminatePreprintIdFromStringSchema)

const toInstant = (published: ImportedEvent['published']): Temporal.Instant =>
  published instanceof Temporal.Instant ? published : published.toZonedDateTime({ timeZone: 'UTC' }).toInstant()

const updateReviewsWithImportedEvent = (reviews: State['reviews'], event: ImportedEvent): State['reviews'] =>
  HashMap.set(
    reviews,
    toKey(event.preprint),
    HashMap.set(
      Option.getOrElse(HashMap.get(reviews, toKey(event.preprint)), () => HashMap.empty<number, Temporal.Instant>()),
      event.id,
      toInstant(event.published),
    ),
  )

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State => ({
  reviews: HashMap.mutate(state.reviews, mutableReviews =>
    Array.reduce(Array.filter(events, Events.matches(importedFilter)), mutableReviews, updateReviewsWithImportedEvent),
  ),
  withdrawn: HashSet.union(
    state.withdrawn,
    HashSet.fromIterable(
      Array.map(Array.filter(events, Events.matches(withdrawnFilter)), event => event.preprintReviewId),
    ),
  ),
})

const query =
  (wasPrereviewRemoved: (id: number) => boolean) =>
  (state: State, input: Input): Result =>
    Option.match(HashMap.get(state.reviews, toKey(input)), {
      onNone: Array.empty,
      onSome: reviews =>
        Array.filter(
          Array.map(
            Array.sortWith(Array.fromIterable(reviews), Tuple.get(1), Order.flip(Temporal.OrderInstant)),
            Tuple.get(0),
          ),
          id => !wasPrereviewRemoved(id) && !HashSet.has(state.withdrawn, id),
        ),
    })

export const ListPreprintReviewIds = (wasPrereviewRemoved: (id: number) => boolean) =>
  Queries.StatefulQuery({
    name: 'PreprintReviews.getPublishedPreprintReviewsForAPreprint.ListPreprintReviewIds',
    inputSchema: Input,
    initialState,
    updateStateWithEvents,
    query: flow(query(wasPrereviewRemoved), Result.succeed),
  })
