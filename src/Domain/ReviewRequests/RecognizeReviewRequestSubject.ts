import { Array, Equal, Match, Option, Result, Schema } from 'effect'
import { UuidSchema } from '../../types/Uuid.ts'
import * as Datasets from '../Datasets/index.ts'
import * as Events from '../Events/index.ts'
import { Commands } from '../Events/index.ts'
import * as Preprints from '../Preprints/index.ts'
import * as Errors from './Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Struct({
  reviewRequestId: UuidSchema,
  subject: Schema.Union([
    Schema.Struct({ type: Schema.Literal('preprint'), id: Preprints.IndeterminatePreprintIdFromStringSchema }),
    Schema.Struct({ type: Schema.Literal('dataset'), id: Datasets.DatasetIdFromString }),
  ]),
})

export type Error =
  | Errors.UnknownReviewRequest
  | Errors.ReviewRequestHasBeenRejected
  | Errors.ReviewRequestHasBeenWithdrawn
  | Errors.ReviewRequestSubjectHasAlreadyBeenRecognized

interface State {
  readonly received: boolean
  readonly recognizedAs: Option.Option<Events.ReviewRequestSubjectWasRecognized['subject']>
  readonly rejected: boolean
  readonly withdrawn: boolean
}

const createFilter = (input: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
      'ReviewRequestWasRejected',
      'ReviewRequestWasWithdrawn',
    ],
    predicates: { reviewRequestId: input.reviewRequestId },
  })

const foldState = (events: ReadonlyArray<Events.Event>, input: Input): State =>
  Array.reduce(
    Array.filter(events, Events.matches(createFilter(input))),
    { received: false, recognizedAs: Option.none(), rejected: false, withdrawn: false },
    (state: State, event): State =>
      Match.valueTags(event, {
        ReviewRequestForAPreprintWasReceived: (received): State => ({
          ...state,
          received: true,
          recognizedAs: Option.some({ type: 'preprint', id: received.preprintId }),
        }),
        ReviewRequestWasReceived: () => ({ ...state, received: true }),
        ReviewRequestSubjectWasRecognized: recognized => ({ ...state, recognizedAs: Option.some(recognized.subject) }),
        ReviewRequestWasRejected: () => ({ ...state, rejected: true }),
        ReviewRequestWasWithdrawn: () => ({ ...state, withdrawn: true }),
      }),
  )

const decide = (state: State, input: Input): Result.Result<Option.Option<Events.Event>, Error> =>
  Result.gen(function* () {
    if (!state.received) {
      return yield* Result.fail(new Errors.UnknownReviewRequest({}))
    }

    if (state.withdrawn) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenWithdrawn({}))
    }

    if (state.rejected) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenRejected({}))
    }

    if (Option.isSome(state.recognizedAs)) {
      if (!Equal.equals(state.recognizedAs.value, input.subject)) {
        return yield* Result.fail(new Errors.ReviewRequestSubjectHasAlreadyBeenRecognized({}))
      }

      return Option.none()
    }

    return Option.some(new Events.ReviewRequestSubjectWasRecognized(input))
  })

export const RecognizeReviewRequestSubject = Commands.Command({
  name: 'ReviewRequests.recognizeReviewRequestSubject',
  inputSchema: Input,
  createFilter,
  foldState,
  decide,
})
