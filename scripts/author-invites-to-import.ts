import { NodeFileSystem } from '@effect/platform-node'
import { Array, Config, Effect, FileSystem, Layer, Logger, pipe, Record, Redacted, Schema, String } from 'effect'
import { KeyValueStore } from 'effect/persistence'
import path from 'node:path'
import * as Redis from '../src/Redis.ts'
import * as RedisKeyValueStore from '../src/RedisKeyValueStore.ts'
import { EmailAddress, OrcidId, Uuid } from '../src/types/index.ts'

const outputFile = path.resolve(import.meta.dirname, '..', 'data', 'author-invites-to-import.json')

const AuthorInviteSchema = Schema.Union([
  Schema.Struct({
    status: Schema.Literal('open'),
    emailAddress: EmailAddress.EmailAddressSchema,
    review: Schema.Number,
  }),
  Schema.Struct({
    status: Schema.Literal('declined'),
    review: Schema.Number,
  }),
  Schema.Struct({
    status: Schema.Literal('assigned'),
    emailAddress: EmailAddress.EmailAddressSchema,
    orcid: OrcidId.OrcidIdSchema,
    persona: Schema.optionalKey(Schema.Literals(['public', 'pseudonym'])),
    review: Schema.Number,
  }),
  Schema.Struct({
    status: Schema.Literal('completed'),
    orcid: OrcidId.OrcidIdSchema,
    review: Schema.Number,
  }),
])

type AuthorInvite = typeof AuthorInviteSchema.Type

const InviteToImportSchema = Schema.Struct({
  invitationId: Uuid.UuidSchema,
  preprintReviewId: Schema.Int,
  status: Schema.TaggedUnion({
    Open: { emailAddress: EmailAddress.EmailAddressSchema },
    Declined: {},
    Assigned: {
      emailAddress: EmailAddress.EmailAddressSchema,
      orcidId: OrcidId.OrcidIdSchema,
      persona: Schema.optional(Schema.Literals(['public', 'pseudonym'])),
    },
    Completed: { orcidId: OrcidId.OrcidIdSchema },
  }),
})

const toStatus = (invite: AuthorInvite) => {
  switch (invite.status) {
    case 'open':
      return { _tag: 'Open' as const, emailAddress: invite.emailAddress }
    case 'declined':
      return { _tag: 'Declined' as const }
    case 'assigned':
      return {
        _tag: 'Assigned' as const,
        emailAddress: invite.emailAddress,
        orcidId: invite.orcid,
        ...(invite.persona === undefined ? {} : { persona: invite.persona }),
      }
    case 'completed':
      return { _tag: 'Completed' as const, orcidId: invite.orcid }
  }
}

const removeZeroWidthCharactersFromEmailAddress = (key: string) => (value: unknown) => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('emailAddress' in value) ||
    typeof value.emailAddress !== 'string'
  ) {
    return Effect.succeed(value)
  }

  const emailAddress = value.emailAddress.replaceAll(/[\u200b-\u200d\u2060]/g, '')

  if (emailAddress === value.emailAddress) {
    return Effect.succeed(value)
  }

  return Effect.as(
    Effect.logWarning('Removed zero-width characters from email address').pipe(Effect.annotateLogs({ key })),
    { ...value, emailAddress },
  )
}

const ExportInvites = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem
  const keyValueStore = yield* KeyValueStore.KeyValueStore

  const keys = yield* keyValueStore.keys

  yield* Effect.logInfo('Found invites').pipe(Effect.annotateLogs({ count: keys.length }))

  const results = yield* Effect.forEach(
    keys,
    key =>
      pipe(
        Schema.decodeUnknownEffect(Uuid.UuidSchema)(key),
        Effect.andThen(keyValueStore.get(key)),
        Effect.flatMap(value => (value === undefined ? Effect.fail('not-found' as const) : Effect.succeed(value))),
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Unknown))),
        Effect.flatMap(removeZeroWidthCharactersFromEmailAddress(key)),
        Effect.flatMap(Schema.decodeUnknownEffect(AuthorInviteSchema)),
        Effect.map(invite => ({ invitationId: key, preprintReviewId: invite.review, status: toStatus(invite) })),
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.toType(InviteToImportSchema))),
        Effect.tapError(error =>
          Effect.logWarning('Unable to export invite').pipe(
            Effect.annotateLogs({ key, error: typeof error === 'string' ? error : error.message }),
          ),
        ),
        Effect.result,
      ),
    { concurrency: 10 },
  )

  const failures = Array.getFailures(results)
  const invites = Array.getSuccesses(results)

  yield* pipe(
    invites,
    Schema.encodeEffect(Schema.fromJsonString(Schema.Array(InviteToImportSchema), { space: 2 })),
    Effect.map(String.concat('\n')),
    Effect.andThen(content => fileSystem.writeFileString(outputFile, content)),
  )

  yield* Effect.logInfo('Exported invites').pipe(
    Effect.annotateLogs({
      exported: Record.map(
        Array.groupBy(invites, (invite): string => invite.status._tag),
        Array.length,
      ),
      failed: failures.length,
      outputFile,
    }),
  )
})

void pipe(
  ExportInvites,
  Effect.provide(
    pipe(
      Layer.effect(KeyValueStore.KeyValueStore, RedisKeyValueStore.make('author-invite')),
      Layer.provide(Redis.layerPersistenceFromDataStore),
      Layer.provide(Redis.layerDataStoreConfig(Config.URL('REDIS_URI').pipe(Config.map(Redacted.make)))),
    ),
  ),
  Effect.provide(NodeFileSystem.layer),
  Effect.provide(Logger.layer([Logger.consolePretty()])),
  Effect.runPromise,
)
