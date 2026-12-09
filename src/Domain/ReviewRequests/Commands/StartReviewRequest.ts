import { Array, Data, flow, Match, Option, Result, Schema } from 'effect'
import type { OrcidId, Uuid } from '../../../types/index.ts'
import * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Commands } from '../../Events/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export interface Input {
  readonly startedAt: Temporal.Instant
  readonly subject: Preprints.IndeterminatePreprintId | Datasets.DatasetId
  readonly reviewRequestId: Uuid.Uuid
  readonly requesterId: OrcidId.OrcidId
}

export type Error = Errors.ReviewRequestWasAlreadyStarted

type State = NotStarted | HasBeenStarted

class NotStarted extends Data.TaggedClass('NotStarted') {}

class HasBeenStarted extends Data.TaggedClass('HasBeenStarted') {}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestByAPrereviewerWasImported',
      'ReviewRequestFromAPreprintServerWasImported',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State => {
  const filteredEvents = Array.filter(events, Events.matches(createFilter(input)))

  return Array.match(filteredEvents, { onNonEmpty: () => new HasBeenStarted(), onEmpty: () => new NotStarted() })
}

const decide = (state: State, input: Input): Result.Result<Events.ReviewRequestEvent, Error> =>
  Match.valueTags(state, {
    HasBeenStarted: () => Result.fail(new Errors.ReviewRequestWasAlreadyStarted({})),
    NotStarted: () =>
      Result.succeed(
        Match.value(input.subject).pipe(
          Match.when(
            Schema.is(Datasets.DatasetId),
            datasetId =>
              new Events.ReviewRequestForADatasetWasStarted({
                startedAt: input.startedAt,
                datasetId,
                reviewRequestId: input.reviewRequestId,
                requesterId: input.requesterId,
              }),
          ),
          Match.when(
            Schema.is(Preprints.IndeterminatePreprintId),
            preprintId =>
              new Events.ReviewRequestForAPreprintWasStarted({
                startedAt: input.startedAt,
                preprintId,
                reviewRequestId: input.reviewRequestId,
                requesterId: input.requesterId,
              }),
          ),
          Match.exhaustive,
        ),
      ),
  })

export const StartReviewRequest = Commands.Command({
  name: 'ReviewRequestCommands.startReviewRequest',
  createFilter,
  foldState,
  decide: flow(decide, Result.map(Option.some)),
})
