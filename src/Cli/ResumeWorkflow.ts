import { Console, Effect, Schema } from 'effect'
import { Command, Prompt } from 'effect/cli'
import { PublishPreprintReview } from '../Domain/PreprintReviews/index.ts'
import { Uuid } from '../types/index.ts'

const resumePublishPreprintReview = Effect.fnUntraced(function* () {
  const preprintReviewId = yield* Prompt.String({
    message: 'Preprint review ID',
    validate: value => (Schema.is(Uuid.UuidSchema)(value) ? Effect.succeed(value) : Effect.fail('Not a UUID')),
  })

  const executionId = yield* PublishPreprintReview.executionId({ preprintReviewId })

  yield* PublishPreprintReview.resume(executionId)

  yield* Console.log(`Resuming ${PublishPreprintReview.name} for ${preprintReviewId}`)
})

const program = Effect.fnUntraced(function* () {
  const resume = yield* Prompt.Select({
    message: 'Which workflow?',
    choices: [{ title: PublishPreprintReview.name, value: resumePublishPreprintReview }],
  })

  yield* resume()
})

export const ResumeWorkflow = Command.make('resume-workflow', {}, program)
