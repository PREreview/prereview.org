import { Context, Effect, type HashSet, Option, pipe, Redacted, Scope } from 'effect'
import { SensitiveData, type SensitiveDataStore } from '../../../EventSourcing/index.ts'
import { NonEmptyString, type OrcidId } from '../../../types/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import { type AccessToken, type OrcidRecordHasNeverBeenConnected, Query } from './Query.ts'

export { OrcidRecordHasNeverBeenConnected } from './Query.ts'

export type OrcidRecordConnection =
  | {
      readonly _tag: 'Connected'
      readonly scopes: HashSet.HashSet<NonEmptyString.NonEmptyString>
      readonly accessToken: Redacted.Redacted<NonEmptyString.NonEmptyString>
    }
  | { readonly _tag: 'Disconnected'; readonly accessToken: Redacted.Redacted<NonEmptyString.NonEmptyString> }

export type GetOrcidRecordConnection = (
  orcidId: OrcidId.OrcidId,
) => Effect.Effect<OrcidRecordConnection, OrcidRecordHasNeverBeenConnected | Queries.UnableToQuery>

export const GetOrcidRecordConnection: Effect.Effect<
  GetOrcidRecordConnection,
  never,
  EventStore.EventStore | SensitiveDataStore.SensitiveDataStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)
  const context = yield* Effect.map(Effect.context<SensitiveDataStore.SensitiveDataStore>(), Context.omit(Scope.Scope))

  return (orcidId: OrcidId.OrcidId) =>
    pipe(
      query(orcidId),
      Effect.flatMap(connection =>
        Effect.map(resolveAccessToken(connection.accessToken), (accessToken): OrcidRecordConnection => ({
          ...connection,
          accessToken,
        })),
      ),
      Effect.provideContext(context),
      Effect.withSpan('Prereviewers.getOrcidRecordConnection', { attributes: { orcidId } }),
    )
})

const resolveAccessToken = (accessToken: AccessToken) =>
  pipe(
    accessToken instanceof SensitiveData.SensitiveDataReference
      ? SensitiveData.resolveSensitiveData(NonEmptyString.NonEmptyStringSchema)(accessToken)
      : Effect.succeed(accessToken),
    Effect.catchTag(['FailedToGetSensitiveData', 'SchemaError'], error => new Queries.UnableToQuery({ cause: error })),
    Effect.flatMap(
      Option.match({
        onNone: () => new Queries.UnableToQuery({ cause: 'The access token is no longer available' }),
        onSome: token => Effect.succeed(Redacted.make(token)),
      }),
    ),
  )
