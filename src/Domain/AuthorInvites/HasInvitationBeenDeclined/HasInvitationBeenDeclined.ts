import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Input, type InvitationNotFound, Query } from './Query.ts'

export type HasInvitationBeenDeclined = (
  input: Input,
) => Effect.Effect<boolean, InvitationNotFound | Queries.UnableToQuery>

export const HasInvitationBeenDeclined: Effect.Effect<HasInvitationBeenDeclined, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (input: Input) =>
      pipe(query(input), Effect.withSpan('AuthorInvites.hasInvitationBeenDeclined', { attributes: { input } }))
  })
