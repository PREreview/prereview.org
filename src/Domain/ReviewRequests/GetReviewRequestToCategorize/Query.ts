import { Array, Match, Option, pipe, Result, Struct, type Types } from 'effect'
import { Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type ReviewRequestToCategorizeDetails =
  ReviewRequestForAPreprintToCategorizeDetails | ReviewRequestForADatasetToCategorizeDetails

export interface ReviewRequestForAPreprintToCategorizeDetails {
  readonly _tag: 'ReviewRequestForAPreprintToCategorize'
  readonly preprintId: Preprints.IndeterminatePreprintId
}

export interface ReviewRequestForADatasetToCategorizeDetails {
  readonly _tag: 'ReviewRequestForADatasetToCategorize'
  readonly datasetId: Datasets.DatasetId
}

export type Input = typeof Input.Type

const Input = Uuid.UuidSchema

export type Result = Result.Result<
  ReviewRequestToCategorizeDetails,
  Errors.ReviewRequestSubjectHasNotBeenRecognized | Errors.UnknownReviewRequest
>

type Subject = Events.ReviewRequestSubjectWasRecognized['subject']

const createFilter = (reviewRequestId: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestWasReceived',
      'ReviewRequestSubjectWasRecognized',
      'ReviewRequestWasAccepted',
      'ReviewRequestByAPrereviewerWasImported',
      'ReviewRequestFromAPreprintServerWasImported',
    ],
    predicates: { reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, reviewRequestId: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(reviewRequestId)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    const persona = Array.findLast(filteredEvents, hasTag('PersonaForAReviewRequestWasChosen'))

    if (Option.isSome(persona)) {
      const started = Array.findLast(
        filteredEvents,
        hasTag('ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted'),
      )

      const published = Array.findLast(filteredEvents, hasTag('ReviewRequestWasPublished'))

      return yield* Option.match(Option.all([started, published]), {
        onNone: () => Result.fail(new Errors.UnknownReviewRequest({})),
        onSome: ([started]) =>
          Result.succeed(
            Match.valueTags(started, {
              ReviewRequestForAPreprintWasStarted: (started): ReviewRequestToCategorizeDetails => ({
                _tag: 'ReviewRequestForAPreprintToCategorize',
                preprintId: started.preprintId,
              }),
              ReviewRequestForADatasetWasStarted: (started): ReviewRequestToCategorizeDetails => ({
                _tag: 'ReviewRequestForADatasetToCategorize',
                datasetId: started.datasetId,
              }),
            }),
          ),
      })
    }

    const received = Array.findLast(
      filteredEvents,
      hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestWasReceived'),
    )

    const accepted = Array.findLast(filteredEvents, hasTag('ReviewRequestWasAccepted'))

    return yield* Option.match(Option.all([received, accepted]), {
      onNone: () =>
        Result.fromOption(
          pipe(
            Array.findLast(filteredEvents, hasTag('ReviewRequestFromAPreprintServerWasImported')),
            Option.orElse(() => Array.findLast(filteredEvents, hasTag('ReviewRequestByAPrereviewerWasImported'))),
            Option.map((imported): ReviewRequestToCategorizeDetails => ({
              _tag: 'ReviewRequestForAPreprintToCategorize',
              preprintId: imported.preprintId,
            })),
          ),
          () => new Errors.UnknownReviewRequest({}),
        ),
      onSome: ([received]) =>
        Result.map(getSubject(received, filteredEvents), subject =>
          Match.value(subject).pipe(
            Match.discriminatorsExhaustive('type')({
              preprint: ({ id }): ReviewRequestToCategorizeDetails => ({
                _tag: 'ReviewRequestForAPreprintToCategorize',
                preprintId: id,
              }),
              dataset: ({ id }): ReviewRequestToCategorizeDetails => ({
                _tag: 'ReviewRequestForADatasetToCategorize',
                datasetId: id,
              }),
            }),
          ),
        ),
    })
  })

type PertinentEvent = Events.EventsForFilter<ReturnType<typeof createFilter>>

const getSubject = (
  received: Types.ExtractTag<PertinentEvent, 'ReviewRequestForAPreprintWasReceived' | 'ReviewRequestWasReceived'>,
  events: ReadonlyArray<PertinentEvent>,
): Result.Result<Subject, Errors.ReviewRequestSubjectHasNotBeenRecognized> =>
  Match.valueTags(received, {
    ReviewRequestForAPreprintWasReceived: (received): Result.Result<Subject> =>
      Result.succeed({ type: 'preprint', id: received.preprintId }),
    ReviewRequestWasReceived: () =>
      Result.fromOption(
        Option.map(Array.findLast(events, hasTag('ReviewRequestSubjectWasRecognized')), Struct.get('subject')),
        () => new Errors.ReviewRequestSubjectHasNotBeenRecognized({}),
      ),
  })

export const Query = Queries.OnDemandQuery({
  name: 'ReviewRequests.getReviewRequestToCategorize.Query',
  inputSchema: Input,
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
