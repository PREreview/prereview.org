import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Error, type Input, Query } from './Query.ts'

export type GetConfirmedPersonaChoice = (
  input: Input,
) => Effect.Effect<'public' | 'pseudonym', Error | Queries.UnableToQuery>

export const GetConfirmedPersonaChoice: Effect.Effect<GetConfirmedPersonaChoice, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (input: Input) =>
      pipe(query(input), Effect.withSpan('AuthorInvites.getConfirmedPersonaChoice', { attributes: { input } }))
  })
