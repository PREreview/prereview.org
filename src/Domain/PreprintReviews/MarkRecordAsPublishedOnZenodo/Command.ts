import { Array, Data, Match, type Option, Result } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export interface Input {
  readonly preprintReviewId: Uuid
}

export class PreprintReviewHasNotBeenImported extends Data.TaggedError('PreprintReviewHasNotBeenImported') {}

export class PreprintReviewHasNotBeenPublished extends Data.TaggedError('PreprintReviewHasNotBeenPublished') {}

export class PreprintReviewDoesNotHaveAZenodoRecord extends Data.TaggedError(
  'PreprintReviewDoesNotHaveAZenodoRecord',
) {}

export type Error =
  PreprintReviewHasNotBeenImported | PreprintReviewHasNotBeenPublished | PreprintReviewDoesNotHaveAZenodoRecord

type State = NotImported | NotPublished | DoesNotHaveARecord | HasAnUnpublishedRecord | HasAPublishedRecord

class NotImported extends Data.TaggedClass('NotImported') {}

class NotPublished extends Data.TaggedClass('NotPublished') {}

class DoesNotHaveARecord extends Data.TaggedClass('DoesNotHaveARecord') {}

class HasAnUnpublishedRecord extends Data.TaggedClass('HasAnUnpublishedRecord') {}

class HasAPublishedRecord extends Data.TaggedClass('HasAPublishedRecord') {}

const createFilter = ({ preprintReviewId }: Input) =>
  Events.EventFilter({
    types: [
      'UnpublishedPreprintReviewImported',
      'PreprintReviewWasPublished',
      'ZenodoRecordForPreprintReviewWasCreated',
      'ZenodoRecordForPreprintReviewWasPublished',
    ],
    predicates: { preprintReviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const tags = Array.map(Array.filter(events, Events.matches(createFilter(input))), event => event._tag)

  if (!Array.contains(tags, 'UnpublishedPreprintReviewImported')) {
    return new NotImported()
  }

  if (!Array.contains(tags, 'PreprintReviewWasPublished')) {
    return new NotPublished()
  }

  if (!Array.contains(tags, 'ZenodoRecordForPreprintReviewWasCreated')) {
    return new DoesNotHaveARecord()
  }

  if (Array.contains(tags, 'ZenodoRecordForPreprintReviewWasPublished')) {
    return new HasAPublishedRecord()
  }

  return new HasAnUnpublishedRecord()
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotImported: () => Result.fail(new PreprintReviewHasNotBeenImported()),
    NotPublished: () => Result.fail(new PreprintReviewHasNotBeenPublished()),
    DoesNotHaveARecord: () => Result.fail(new PreprintReviewDoesNotHaveAZenodoRecord()),
    HasAnUnpublishedRecord: () =>
      Result.succeedSome(
        new Events.ZenodoRecordForPreprintReviewWasPublished({ preprintReviewId: input.preprintReviewId }),
      ),
    HasAPublishedRecord: () => Result.succeedNone,
  })

export const Command = Commands.Command({
  name: 'PreprintReviews.markRecordAsPublishedOnZenodo',
  createFilter,
  foldState,
  decide,
})
