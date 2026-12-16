import { Array, Data, Match, type Option, Result } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
  readonly recordId: number
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewAlreadyHasAZenodoRecord extends Data.TaggedError('PreprintReviewAlreadyHasAZenodoRecord') {}

export type Error = PreprintReviewHasNotBeenImported | PreprintReviewAlreadyHasAZenodoRecord

type State = NotImported | AlreadyHasARecord | DoesNotHaveARecord

class NotImported extends Data.TaggedClass('NotImported') {}

class AlreadyHasARecord extends Data.TaggedClass('AlreadyHasARecord') {}

class DoesNotHaveARecord extends Data.TaggedClass('DoesNotHaveARecord') {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: ['UnpublishedPreprintReviewImported', 'ZenodoRecordForPreprintReviewWasCreated'],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const tags = Array.map(Array.filter(events, Events.matches(createFilter(input))), event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (Array.contains(tags, 'ZenodoRecordForPreprintReviewWasCreated')) {
    return new AlreadyHasARecord()
  }

  return new DoesNotHaveARecord()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    AlreadyHasARecord: () => Result.fail(new PreprintReviewAlreadyHasAZenodoRecord()),
    DoesNotHaveARecord: () =>
      Result.succeedSome(
        new Events.ZenodoRecordForPreprintReviewWasCreated({
          preprintReviewId: input.preprintReviewId,
          recordId: input.recordId,
        }),
      ),
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.markRecordCreatedOnZenodo',
  createFilter,
  foldState,
  decide,
})
