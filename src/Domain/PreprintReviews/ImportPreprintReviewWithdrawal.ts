import { Array, Data, Equal, type Equivalence, Match, Option, Result, Struct } from 'effect'
import { Temporal } from '../../types/index.ts'
import * as Events from '../Events/index.ts'
import { Commands } from '../Events/index.ts'

export type Input = Omit<typeof Events.PreprintReviewWithdrawalImported.Type, '_tag'>

export class UnexpectedPreviousImport extends Data.TaggedError('UnexpectedPreviousImport')<{
  difference: keyof Input
}> {}

export type Error = UnexpectedPreviousImport

type State = NotImported | AlreadyImported

class NotImported extends Data.TaggedClass('NotImported') {}
class AlreadyImported extends Data.TaggedClass('AlreadyImported')<{
  event: Events.PreprintReviewWithdrawalImported
}> {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: ['PreprintReviewWithdrawalImported'],
    predicates: { preprintReviewId: input.preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Option.match(Array.findLast(events, Events.matches(createFilter(input))), {
    onNone: () => new NotImported(),
    onSome: event => new AlreadyImported({ event }),
  })

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> => {
  const event = new Events.PreprintReviewWithdrawalImported(input)

  return Match.valueTags(state, {
    NotImported: () => Result.succeedSome(event),
    AlreadyImported: ({ event: previous }) =>
      Option.match(findDifference(previous, event), {
        onNone: () => Result.succeedNone,
        onSome: difference => Result.fail(new UnexpectedPreviousImport({ difference })),
      }),
  })
}

export const ImportPreprintReviewWithdrawal = Commands.Command({
  name: 'PreprintReviews.importPreprintReviewWithdrawal',
  createFilter,
  foldState,
  decide,
})

const findDifference = (
  previous: Events.PreprintReviewWithdrawalImported,
  current: Events.PreprintReviewWithdrawalImported,
): Option.Option<keyof Input> =>
  Array.findFirst(Struct.keys(Struct.omit(Events.PreprintReviewWithdrawalImported.fields, ['_tag'])), key => {
    if (key === 'withdrawnAt') {
      return !WithdrawnAtEquivalence(previous.withdrawnAt, current.withdrawnAt)
    }

    return !Equal.equals(previous[key], current[key])
  })

const WithdrawnAtEquivalence: Equivalence.Equivalence<Input['withdrawnAt']> = (a, b) => {
  if (a instanceof Temporal.Instant && b instanceof Temporal.Instant) {
    return a.equals(b)
  }

  return a === b
}
