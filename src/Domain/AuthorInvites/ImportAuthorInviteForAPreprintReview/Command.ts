import { Array, Data, Equal, Match, Option, Result, Struct } from 'effect'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = Omit<typeof Events.AuthorInviteForAPreprintReviewImported.Type, '_tag'>

export class UnexpectedPreviousImport extends Data.TaggedError('UnexpectedPreviousImport')<{
  difference: keyof Input
}> {}

export type Error = UnexpectedPreviousImport

type State = NotImported | AlreadyImported

class NotImported extends Data.TaggedClass('NotImported') {}
class AlreadyImported extends Data.TaggedClass('AlreadyImported')<{
  event: Events.AuthorInviteForAPreprintReviewImported
}> {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: ['AuthorInviteForAPreprintReviewImported'],
    predicates: { invitationId: input.invitationId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Option.match(Array.findLast(events, Events.matches(createFilter(input))), {
    onNone: () => new NotImported(),
    onSome: event => new AlreadyImported({ event }),
  })

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> => {
  const event = new Events.AuthorInviteForAPreprintReviewImported(input)

  return Match.valueTags(state, {
    NotImported: () => Result.succeedSome(event),
    AlreadyImported: ({ event: previous }) =>
      Option.match(findDifference(previous, event), {
        onNone: () => Result.succeedNone,
        onSome: difference => Result.fail(new UnexpectedPreviousImport({ difference })),
      }),
  })
}

export const Command = Commands.Command({
  name: 'AuthorInvites.importAuthorInviteForAPreprintReview',
  createFilter,
  foldState,
  decide,
})

const findDifference = (
  previous: Events.AuthorInviteForAPreprintReviewImported,
  current: Events.AuthorInviteForAPreprintReviewImported,
): Option.Option<keyof Input> =>
  Array.findFirst(
    Struct.keys(Struct.omit(Events.AuthorInviteForAPreprintReviewImported.fields, ['_tag'])),
    key => !Equal.equals(previous[key], current[key]),
  )
