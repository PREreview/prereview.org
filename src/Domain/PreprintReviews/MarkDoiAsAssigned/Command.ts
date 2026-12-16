import { Array, Data, Match, Option, Result } from 'effect'
import type { Doi } from '../../../types/Doi.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
  readonly doi: Doi
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewAlreadyHasADoi extends Data.TaggedError('PreprintReviewAlreadyHasADoi') {}

export type Error = PreprintReviewHasNotBeenImported | PreprintReviewAlreadyHasADoi

type State = NotImported | AlreadyHasADoi | DoesNotHaveADoi

class NotImported extends Data.TaggedClass('NotImported') {}

class AlreadyHasADoi extends Data.TaggedClass('AlreadyHasADoi')<{ doi: Doi }> {}

class DoesNotHaveADoi extends Data.TaggedClass('DoesNotHaveADoi') {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: ['UnpublishedPreprintReviewImported', 'PreprintReviewWasAssignedADoi'],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  if (!Array.some(filteredEvents, event => event._tag === 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  return Option.match(
    Array.findLast(
      filteredEvents,
      (event): event is Events.PreprintReviewWasAssignedADoi => event._tag === 'PreprintReviewWasAssignedADoi',
    ),
    {
      onNone: () => new DoesNotHaveADoi(),
      onSome: ({ doi }) => new AlreadyHasADoi({ doi }),
    },
  )
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    AlreadyHasADoi: ({ doi }) =>
      doi === input.doi ? Result.succeedNone : Result.fail(new PreprintReviewAlreadyHasADoi()),
    DoesNotHaveADoi: () =>
      Result.succeedSome(
        new Events.PreprintReviewWasAssignedADoi({ preprintReviewId: input.preprintReviewId, doi: input.doi }),
      ),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.markDoiAsAssigned',
  createFilter,
  foldState,
  decide,
})
