import { Array, Data, Match, Option, Result, Schema } from 'effect'
import { OrcidId, Temporal, Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  orcidId: OrcidId.OrcidIdSchema,
  reviewId: Schema.Union([Uuid.UuidSchema, Schema.Int]),
  putCode: Schema.Int,
  addedAt: Temporal.InstantSchema,
})

export type Error = ReviewIsAlreadyOnTheRecord | ReviewWasRemovedByThePrereviewer

export class ReviewIsAlreadyOnTheRecord extends Data.TaggedError('ReviewIsAlreadyOnTheRecord') {}

export class ReviewWasRemovedByThePrereviewer extends Data.TaggedError('ReviewWasRemovedByThePrereviewer') {}

type State = NotOnTheRecord | OnTheRecord | RemovedByThePrereviewer

class NotOnTheRecord extends Data.TaggedClass('NotOnTheRecord') {}

class OnTheRecord extends Data.TaggedClass('OnTheRecord')<{ putCode: number }> {}

class RemovedByThePrereviewer extends Data.TaggedClass('RemovedByThePrereviewer') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewOnAnOrcidRecordWasImported',
      'ReviewWasAddedToAnOrcidRecord',
      'ReviewWasRemovedFromAnOrcidRecord',
      'PrereviewerRemovedAReviewFromTheirOrcidRecord',
    ],
    predicates: { orcidId: input.orcidId, reviewId: input.reviewId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const lastEvent = Array.findLast(events, Events.matches(createFilter(input)))

  return Option.match(lastEvent, {
    onNone: () => new NotOnTheRecord(),
    onSome: Match.valueTags({
      ReviewOnAnOrcidRecordWasImported: ({ putCode }) => new OnTheRecord({ putCode }),
      ReviewWasAddedToAnOrcidRecord: ({ putCode }) => new OnTheRecord({ putCode }),
      ReviewWasRemovedFromAnOrcidRecord: () => new NotOnTheRecord(),
      PrereviewerRemovedAReviewFromTheirOrcidRecord: () => new RemovedByThePrereviewer(),
    }),
  })
}

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Match.valueTags(state, {
    NotOnTheRecord: () => Result.succeed(Option.some(new Events.ReviewWasAddedToAnOrcidRecord(input))),
    OnTheRecord: ({ putCode }) =>
      putCode === input.putCode ? Result.succeed(Option.none()) : Result.fail(new ReviewIsAlreadyOnTheRecord()),
    RemovedByThePrereviewer: () => Result.fail(new ReviewWasRemovedByThePrereviewer()),
  })

export const Command = Commands.Command({
  name: 'Prereviewers.recordReviewAddedToAnOrcidRecord',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
