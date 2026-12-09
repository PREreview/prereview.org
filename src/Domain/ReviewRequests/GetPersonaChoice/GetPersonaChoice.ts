import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenPublished,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type Input, type PersonaChoice, Query } from './Query.ts'

export type GetPersonaChoice = (
  input: Input,
) => Effect.Effect<PersonaChoice, UnknownReviewRequest | ReviewRequestHasBeenPublished | ReviewRequestsAreUnavailable>

export const GetPersonaChoice: Effect.Effect<GetPersonaChoice, never, EventStore.EventStore> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.getPersonaChoice', { attributes: input }),
    )
})
