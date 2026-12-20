import { Array, HashMap, Match, Result } from 'effect'
import { Doi, type Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import { PrereviewIsNotFound } from '../Prereview.ts'

export type Input = Doi.Doi

export type Result = Uuid.Uuid | number

type PertinentEvent = Events.EventsForFilter<typeof filter>

const filter = Events.EventFilter({
  types: ['PreprintReviewImported', 'PreprintReviewWasAssignedADoi', 'DatasetReviewWasAssignedADoi'],
})

type State = HashMap.HashMap<string, Uuid.Uuid | number>

// DOIs are case-insensitive, but they aren't always stored in the same case.
const toKey = (doi: Doi.Doi): string => doi.toLowerCase()

const toEntry = (event: PertinentEvent): readonly [Doi.Doi, Uuid.Uuid | number] =>
  Match.valueTags(event, {
    PreprintReviewImported: ({ doi, id }) => [doi, id] as const,
    PreprintReviewWasAssignedADoi: ({ doi, preprintReviewId }) => [doi, preprintReviewId] as const,
    DatasetReviewWasAssignedADoi: ({ doi, datasetReviewId }) => [doi, datasetReviewId] as const,
  })

const updateStateWithEvents = (state: State, events: Array.NonEmptyReadonlyArray<Events.Event>): State =>
  HashMap.mutate(state, mutableState =>
    Array.reduce(events, mutableState, (currentState, event) => {
      if (!Events.matches(event, filter)) {
        return currentState
      }

      const [doi, id] = toEntry(event)

      return HashMap.set(currentState, toKey(doi), id)
    }),
  )

const query = (state: State, input: Input): Result.Result<Result, PrereviewIsNotFound> =>
  Result.fromOption(HashMap.get(state, toKey(input)), () => new PrereviewIsNotFound())

export const Query = Queries.StatefulQuery({
  name: 'Prereviews.getPrereviewIdForADoi.Query',
  inputSchema: Doi.DoiSchema,
  initialState: HashMap.empty<string, Uuid.Uuid | number>(),
  updateStateWithEvents,
  query,
})
