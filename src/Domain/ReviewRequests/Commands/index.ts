import { Context, Effect, flow, Layer, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import { Commands, EventStore } from '../../Events/index.ts'
import { ChoosePersona } from './ChoosePersona.ts'
import { PublishReviewRequest } from './PublishReviewRequest.ts'
import * as RecordEmailSentToAcknowledgeReviewRequest from './RecordEmailSentToAcknowledgeReviewRequest.ts'
import * as RecordFailureToCategorizeReviewRequest from './RecordFailureToCategorizeReviewRequest.ts'
import { RecordReviewRequestSharedOnTheCommunitySlack } from './RecordReviewRequestSharedOnTheCommunitySlack.ts'
import { StartReviewRequest } from './StartReviewRequest.ts'
import { WithdrawReviewRequest } from './WithdrawReviewRequest.ts'

export class ReviewRequestCommands extends Context.Service<
  ReviewRequestCommands,
  {
    startReviewRequest: Commands.FromCommand<typeof StartReviewRequest>
    choosePersona: Commands.FromCommand<typeof ChoosePersona>
    publishReviewRequest: Commands.FromCommand<typeof PublishReviewRequest>
    withdrawReviewRequest: Commands.FromCommand<typeof WithdrawReviewRequest>
    recordReviewRequestSharedOnTheCommunitySlack: Commands.FromCommand<
      typeof RecordReviewRequestSharedOnTheCommunitySlack
    >
    recordFailureToCategorizeReviewRequest: CommandHandler<RecordFailureToCategorizeReviewRequest.Command>
    recordEmailSentToAcknowledgeReviewRequest: CommandHandler<RecordEmailSentToAcknowledgeReviewRequest.Command>
  }
>()('ReviewRequestCommands') {}

type CommandHandler<Command extends { reviewRequestId: Uuid.Uuid }, Error = never> = (
  command: Command,
) => Effect.Effect<void, Commands.UnableToHandleCommand | Error>

export const startReviewRequest = (...args: Parameters<(typeof ReviewRequestCommands.Service)['startReviewRequest']>) =>
  ReviewRequestCommands.use(service => service.startReviewRequest(...args))

export const choosePersona = (...args: Parameters<(typeof ReviewRequestCommands.Service)['choosePersona']>) =>
  ReviewRequestCommands.use(service => service.choosePersona(...args))

export const publishReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['publishReviewRequest']>
) => ReviewRequestCommands.use(service => service.publishReviewRequest(...args))

export const withdrawReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['withdrawReviewRequest']>
) => ReviewRequestCommands.use(service => service.withdrawReviewRequest(...args))

export const recordReviewRequestSharedOnTheCommunitySlack = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['recordReviewRequestSharedOnTheCommunitySlack']>
) => ReviewRequestCommands.use(service => service.recordReviewRequestSharedOnTheCommunitySlack(...args))

export const recordFailureToCategorizeReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['recordFailureToCategorizeReviewRequest']>
) => ReviewRequestCommands.use(service => service.recordFailureToCategorizeReviewRequest(...args))

export const recordEmailSentToAcknowledgeReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestCommands.Service)['recordEmailSentToAcknowledgeReviewRequest']>
) => ReviewRequestCommands.use(service => service.recordEmailSentToAcknowledgeReviewRequest(...args))

const makeReviewRequestCommands: Effect.Effect<typeof ReviewRequestCommands.Service, never, EventStore.EventStore> =
  Effect.gen(function* () {
    const context = yield* Effect.map(Effect.context<EventStore.EventStore>(), Context.omit(Scope.Scope))

    return {
      startReviewRequest: yield* Commands.makeCommand(StartReviewRequest),
      choosePersona: yield* Commands.makeCommand(ChoosePersona),
      publishReviewRequest: yield* Commands.makeCommand(PublishReviewRequest),
      withdrawReviewRequest: yield* Commands.makeCommand(WithdrawReviewRequest),
      recordReviewRequestSharedOnTheCommunitySlack: yield* Commands.makeCommand(
        RecordReviewRequestSharedOnTheCommunitySlack,
      ),
      recordFailureToCategorizeReviewRequest: command =>
        pipe(
          command,
          RecordFailureToCategorizeReviewRequest.decide,
          EventStore.append,
          Effect.catchTag('FailedToCommitEvent', cause => new Commands.UnableToHandleCommand({ cause })),
          Effect.provide(context),
        ),
      recordEmailSentToAcknowledgeReviewRequest: flow(
        RecordEmailSentToAcknowledgeReviewRequest.decide,
        EventStore.append,
        Effect.catchTag('FailedToCommitEvent', cause => new Commands.UnableToHandleCommand({ cause })),
        Effect.provide(context),
      ),
    }
  })

export const commandsLayer = Layer.effect(ReviewRequestCommands, makeReviewRequestCommands)
