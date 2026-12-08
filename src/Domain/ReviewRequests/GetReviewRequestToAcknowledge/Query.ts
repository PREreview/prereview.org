import { Array, Match, Option, Result, Struct, type Types } from 'effect'
import { type EmailAddress, type Name, Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type ReviewRequestToAcknowledgeDetails =
  ReviewRequestForAPreprintToAcknowledgeDetails | ReviewRequestForADatasetToAcknowledgeDetails

export interface ReviewRequestForAPreprintToAcknowledgeDetails {
  readonly _tag: 'ReviewRequestForAPreprintToAcknowledge'
  readonly requester: { name: Name.Name; emailAddress: EmailAddress.EmailAddress }
  readonly preprintId: Preprints.IndeterminatePreprintId
}

export interface ReviewRequestForADatasetToAcknowledgeDetails {
  readonly _tag: 'ReviewRequestForADatasetToAcknowledge'
  readonly requester: { name: Name.Name; emailAddress: EmailAddress.EmailAddress }
  readonly datasetId: Datasets.DatasetId
}

type Subject = Events.ReviewRequestSubjectWasRecognized['subject']

export type Input = typeof Input.Type

const Input = Uuid.UuidSchema

export type Result = Result.Result<
  ReviewRequestToAcknowledgeDetails,
  | Errors.ReviewRequestCannotBeAcknowledged
  | Errors.ReviewRequestWasAlreadyAcknowledged
  | Errors.ReviewRequestHasBeenRejected
  | Errors.ReviewRequestHasNotBeenAccepted
  | Errors.ReviewRequestSubjectHasNotBeenRecognized
  | Errors.UnknownReviewRequest
>

const createFilter = (reviewRequestId: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
      'EmailToAcknowledgeAReviewRequestWasSent',
    ],
    predicates: { reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, reviewRequestId: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(reviewRequestId)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    const received = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag(
          'ReviewRequestForAPreprintWasReceived',
          'ReviewRequestForADatasetWasReceived',
          'ReviewRequestWasReceived',
        ),
      ),
      () => new Errors.UnknownReviewRequest({}),
    )

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenRejected({}))
    }

    if (!Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasNotBeenAccepted({}))
    }

    if (Array.some(filteredEvents, hasTag('EmailToAcknowledgeAReviewRequestWasSent'))) {
      return yield* Result.fail(new Errors.ReviewRequestWasAlreadyAcknowledged({}))
    }

    const subject = yield* getSubject(received, filteredEvents)

    const requester = Option.flatMap(received.requester, requester =>
      Option.all({ name: Option.some(requester.name), emailAddress: Option.fromNullishOr(requester.emailAddress) }),
    )

    return yield* Option.match(requester, {
      onNone: () => Result.fail(new Errors.ReviewRequestCannotBeAcknowledged({})),
      onSome: requester =>
        Result.succeed(
          Match.value(subject).pipe(
            Match.discriminatorsExhaustive('type')({
              preprint: ({ id }): ReviewRequestToAcknowledgeDetails => ({
                _tag: 'ReviewRequestForAPreprintToAcknowledge',
                requester,
                preprintId: id,
              }),
              dataset: ({ id }): ReviewRequestToAcknowledgeDetails => ({
                _tag: 'ReviewRequestForADatasetToAcknowledge',
                requester,
                datasetId: id,
              }),
            }),
          ),
        ),
    })
  })

type PertinentEvent = Events.EventsForFilter<ReturnType<typeof createFilter>>

const getSubject = (
  received: Types.ExtractTag<
    PertinentEvent,
    'ReviewRequestForAPreprintWasReceived' | 'ReviewRequestForADatasetWasReceived' | 'ReviewRequestWasReceived'
  >,
  events: ReadonlyArray<PertinentEvent>,
): Result.Result<Subject, Errors.ReviewRequestSubjectHasNotBeenRecognized> =>
  Match.valueTags(received, {
    ReviewRequestForAPreprintWasReceived: (received): Result.Result<Subject> =>
      Result.succeed({ type: 'preprint', id: received.preprintId }),
    ReviewRequestForADatasetWasReceived: (received): Result.Result<Subject> =>
      Result.succeed({ type: 'dataset', id: received.datasetId }),
    ReviewRequestWasReceived: () =>
      Result.fromOption(
        Option.map(Array.findLast(events, hasTag('ReviewRequestSubjectWasRecognized')), Struct.get('subject')),
        () => new Errors.ReviewRequestSubjectHasNotBeenRecognized({}),
      ),
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReviewRequestToAcknowledge.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
