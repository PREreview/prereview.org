import { Console, Effect, pipe } from 'effect'
import { Argument, Command, Flag } from 'effect/cli'
import { categorizeReviewRequest, ReviewRequests } from '../Domain/ReviewRequests/index.ts'
import { OpenAlexWorks } from '../ExternalInteractions/index.ts'
import { Uuid } from '../types/index.ts'

const reviewRequestId = pipe(Argument.String('reviewRequestId'), Argument.withSchema(Uuid.UuidSchema))

const dryRun = Flag.Boolean('dry-run').pipe(Flag.withDefault(false))

const program = Effect.fnUntraced(function* ({
  dryRun,
  reviewRequestId,
}: {
  dryRun: boolean
  reviewRequestId: Uuid.Uuid
}) {
  const { preprint } = yield* ReviewRequests.getReviewRequestToCategorize(reviewRequestId)

  const categories = yield* OpenAlexWorks.getCategoriesForAReviewRequest(preprint.id)

  if (dryRun) {
    yield* Console.log({
      language: preprint.language,
      topics: categories.topics,
      reviewRequestId,
    })

    return
  }

  yield* categorizeReviewRequest({
    language: preprint.language,
    topics: categories.topics,
    reviewRequestId,
  })
})

export const CategorizeReviewRequest = Command.make('categorize-review-request', { dryRun, reviewRequestId }, program)
