import { Context, Effect, Layer } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { WithdrawReviewRequest } from './WithdrawReviewRequest.ts'

export class ReviewRequestCommands extends Context.Service<
  ReviewRequestCommands,
  {
    withdrawReviewRequest: Commands.FromCommand<typeof WithdrawReviewRequest>
  }
>()('ReviewRequestCommands') {}

export const withdrawReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['withdrawReviewRequest']>
) => ReviewRequestCommands.use(service => service.withdrawReviewRequest(...args))

const makeReviewRequestCommands: Effect.Effect<typeof ReviewRequestCommands.Service, never, EventStore.EventStore> =
  Effect.gen(function* () {
    return {
      withdrawReviewRequest: yield* Commands.makeCommand(WithdrawReviewRequest),
    }
  })

export const commandsLayer = Layer.effect(ReviewRequestCommands, makeReviewRequestCommands)
