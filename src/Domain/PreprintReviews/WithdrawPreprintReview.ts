import { Array, Option, Result } from 'effect'
import * as Events from '../Events/index.ts'
import { Commands } from '../Events/index.ts'
import * as Errors from './Errors.ts'

export interface Input {
  readonly preprintReviewId: number
  readonly withdrawnAt: Temporal.Instant
  readonly reason: 'requested-by-author'
}

export type Error = Errors.PreprintReviewNotFound

interface State {
  readonly published: boolean
  readonly withdrawn: boolean
}

const createFilter = (input: Input) =>
  Events.EventFilter([
    { types: ['PreprintReviewImported'], predicates: { id: input.preprintReviewId } },
    {
      types: ['PreprintReviewWasWithdrawn', 'PreprintReviewWithdrawalImported'],
      predicates: { preprintReviewId: input.preprintReviewId },
    },
  ])

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  return {
    published: Array.some(filteredEvents, event => event._tag === 'PreprintReviewImported'),
    withdrawn: Array.some(
      filteredEvents,
      event => event._tag === 'PreprintReviewWasWithdrawn' || event._tag === 'PreprintReviewWithdrawalImported',
    ),
  }
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> => {
  if (!state.published) {
    return Result.fail(new Errors.PreprintReviewNotFound({}))
  }

  if (state.withdrawn) {
    return Result.succeed(Option.none())
  }

  return Result.succeed(Option.some(new Events.PreprintReviewWasWithdrawn(input)))
}

export const WithdrawPreprintReview = Commands.Command({
  name: 'PreprintReviews.withdrawPreprintReview',
  createFilter,
  foldState,
  decide,
})
