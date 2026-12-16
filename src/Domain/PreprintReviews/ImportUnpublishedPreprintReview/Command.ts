import { Array, Data, type Option, Result } from 'effect'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = Omit<typeof Events.UnpublishedPreprintReviewImported.Type, '_tag'>

export class PreprintReviewHasAlreadyBeenImported extends Data.TaggedError('PreprintReviewHasAlreadyBeenImported') {}

export type Error = PreprintReviewHasAlreadyBeenImported

type State = NotImported | AlreadyImported

class NotImported extends Data.TaggedClass('NotImported') {}

class AlreadyImported extends Data.TaggedClass('AlreadyImported') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: ['UnpublishedPreprintReviewImported'],
    predicates: { preprintReviewId: input.preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.some(events, Events.matches(createFilter(input))) ? new AlreadyImported() : new NotImported()

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> => {
  if (state._tag === 'AlreadyImported') {
    return Result.fail(new PreprintReviewHasAlreadyBeenImported())
  }

  return Result.succeedSome(new Events.UnpublishedPreprintReviewImported(input))
}

export const Command = Commands.Command({
  name: 'PreprintReviews.importUnpublishedPreprintReview',
  createFilter,
  foldState,
  decide,
})
