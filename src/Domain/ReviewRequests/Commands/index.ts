import { Context, Effect, Layer } from 'effect'
import { Commands, type EventStore } from '../../Events/index.ts'
import { ChoosePersona } from './ChoosePersona.ts'
import { PublishReviewRequest } from './PublishReviewRequest.ts'
import { WithdrawReviewRequest } from './WithdrawReviewRequest.ts'

export class ReviewRequestCommands extends Context.Service<
  ReviewRequestCommands,
  {
    choosePersona: Commands.FromCommand<typeof ChoosePersona>
    publishReviewRequest: Commands.FromCommand<typeof PublishReviewRequest>
    withdrawReviewRequest: Commands.FromCommand<typeof WithdrawReviewRequest>
  }
>()('ReviewRequestCommands') {}

export const choosePersona = (...args: Parameters<(typeof ReviewRequestCommands.Service)['choosePersona']>) =>
  ReviewRequestCommands.use(service => service.choosePersona(...args))

export const publishReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['publishReviewRequest']>
) => ReviewRequestCommands.use(service => service.publishReviewRequest(...args))

export const withdrawReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['withdrawReviewRequest']>
) => ReviewRequestCommands.use(service => service.withdrawReviewRequest(...args))

const makeReviewRequestCommands: Effect.Effect<typeof ReviewRequestCommands.Service, never, EventStore.EventStore> =
  Effect.gen(function* () {
    return {
      choosePersona: yield* Commands.makeCommand(ChoosePersona),
      publishReviewRequest: yield* Commands.makeCommand(PublishReviewRequest),
      withdrawReviewRequest: yield* Commands.makeCommand(WithdrawReviewRequest),
    }
  })

export const commandsLayer = Layer.effect(ReviewRequestCommands, makeReviewRequestCommands)
