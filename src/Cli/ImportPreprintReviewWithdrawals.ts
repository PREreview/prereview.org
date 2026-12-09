import { Array, Console, Effect, pipe, Result, Schema, Stdio, Stream, Struct } from 'effect'
import { Command } from 'effect/cli'
import * as Events from '../Domain/Events/index.ts'
import { PreprintReviews } from '../Domain/PreprintReviews/index.ts'

const WithdrawalToImportSchema = Schema.Struct(Struct.omit(Events.PreprintReviewWithdrawalImported.fields, ['_tag']))

const program = Effect.fnUntraced(function* () {
  const preprintReviews = yield* PreprintReviews

  const stdio = yield* Stdio.Stdio

  const input = yield* Stream.mkString(Stream.decodeText(stdio.stdin))

  const items = yield* Schema.decodeEffect(Schema.fromJsonString(Schema.Array(WithdrawalToImportSchema)))(input)

  yield* Console.log(`importing ${Array.length(items)} preprint review withdrawals`)

  const results = yield* Effect.forEach(items, item =>
    pipe(
      preprintReviews.importPreprintReviewWithdrawal(item),
      Effect.result,
      Effect.map(Result.mapError(error => ({ id: item.preprintReviewId, error }))),
    ),
  )

  const [successes, failures] = Array.separate(results)

  yield* Console.log(`successfully processed ${Array.length(successes)} preprint review withdrawals`)

  if (Array.isArrayNonEmpty(failures)) {
    yield* Console.error(`failed to import ${Array.length(failures)} preprint review withdrawals:`)
    yield* Effect.forEach(failures, ({ id, error }) =>
      Console.error(
        `  ${id}: ${error._tag === 'UnexpectedPreviousImport' ? `${error._tag} (${error.difference} differs)` : error._tag}`,
      ),
    )
  }
})

export const ImportPreprintReviewWithdrawals = Command.make('import-preprint-review-withdrawals', {}, program)
