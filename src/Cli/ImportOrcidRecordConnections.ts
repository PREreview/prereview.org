import { Array, Console, Effect, pipe, Record, Redacted, Result } from 'effect'
import { Command } from 'effect/cli'
import { Prereviewers } from '../Domain/Prereviewers/index.ts'
import * as OrcidTokens from '../OrcidTokens.ts'

const program = Effect.fnUntraced(function* () {
  const prereviewers = yield* Prereviewers

  const orcidTokens = yield* OrcidTokens.getAll()

  yield* Console.log(`importing ${Record.size(orcidTokens)} ORCID record connections`)

  const results = yield* Effect.forEach(Record.toEntries(orcidTokens), ([orcidId, orcidToken]) =>
    pipe(
      prereviewers.importOrcidRecordConnection({
        orcidId,
        scopes: orcidToken.scopes,
        accessToken: Redacted.make(orcidToken.accessToken),
      }),
      Effect.as('imported' as const),
      Effect.catchTag('OrcidRecordConnectionIsMissingScopes', () => Effect.succeed('skipped' as const)),
      Effect.result,
      Effect.map(Result.mapError(error => ({ orcidId, error }))),
    ),
  )

  const [successes, failures] = Array.separate(results)

  yield* Console.log(
    `successfully processed ${Array.length(Array.filter(successes, result => result === 'imported'))} ORCID record connections`,
  )
  yield* Console.log(
    `skipped ${Array.length(Array.filter(successes, result => result === 'skipped'))} ORCID record connections without permission to add activities`,
  )

  if (Array.isArrayNonEmpty(failures)) {
    yield* Console.error(`failed to import ${Array.length(failures)} ORCID record connections:`)
    yield* Effect.forEach(failures, ({ orcidId, error }) => Console.error(`  ${orcidId}: ${error._tag}`))
  }
})

export const ImportOrcidRecordConnections = Command.make('import-orcid-record-connections', {}, program)
