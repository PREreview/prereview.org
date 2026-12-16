import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type Input, type InvitationNotFound, Query } from './Query.ts'

export type HasInvitationBeenAcceptedByAnyone = (
  input: Input,
) => Effect.Effect<boolean, InvitationNotFound | Queries.UnableToQuery>

export const HasInvitationBeenAcceptedByAnyone: Effect.Effect<
  HasInvitationBeenAcceptedByAnyone,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(query(input), Effect.withSpan('AuthorInvites.hasInvitationBeenAcceptedByAnyone', { attributes: { input } }))
})
