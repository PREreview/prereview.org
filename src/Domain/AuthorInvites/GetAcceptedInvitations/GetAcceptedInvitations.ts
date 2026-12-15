import { type Array, Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type AcceptedInvitation, type Input, type InvitationNotFound, Query } from './Query.ts'

export type GetAcceptedInvitations = (
  input: Input,
) => Effect.Effect<Array.NonEmptyReadonlyArray<AcceptedInvitation>, InvitationNotFound | Queries.UnableToQuery>

export const GetAcceptedInvitations: Effect.Effect<GetAcceptedInvitations, never, EventStore.EventStore> = Effect.gen(
  function* () {
    const query = yield* Queries.makeOnDemandQuery(Query)

    return (input: Input) =>
      pipe(query(input), Effect.withSpan('AuthorInvites.getAcceptedInvitations', { attributes: { ...input } }))
  },
)
