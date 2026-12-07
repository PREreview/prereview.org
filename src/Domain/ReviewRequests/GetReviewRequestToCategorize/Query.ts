import { Array, Match, Option, pipe, Result, type Types } from 'effect'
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

export type Result = Result.Result<ReviewRequestToCategorizeDetails, Errors.UnknownReviewRequest>

const createFilter = (reviewRequestId: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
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
      const started = Array.findLast(filteredEvents, hasTag('ReviewRequestForAPreprintWasStarted'))

      const published = Array.findLast(filteredEvents, hasTag('ReviewRequestWasPublished'))

      return yield* Option.match(Option.all([started, published]), {
        onNone: () => Result.fail(new Errors.UnknownReviewRequest({})),
        onSome: ([started]) =>
          Result.succeed({ _tag: 'ReviewRequestForAPreprintToCategorize' as const, preprintId: started.preprintId }),
      })
    }

    const received = Array.findLast(
      filteredEvents,
      hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestForADatasetWasReceived'),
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
        Result.succeed(
          Match.valueTags(received, {
            ReviewRequestForAPreprintWasReceived: (received): ReviewRequestToCategorizeDetails => ({
              _tag: 'ReviewRequestForAPreprintToCategorize',
              preprintId: received.preprintId,
            }),
            ReviewRequestForADatasetWasReceived: (received): ReviewRequestToCategorizeDetails => ({
              _tag: 'ReviewRequestForADatasetToCategorize',
              datasetId: received.datasetId,
            }),
          }),
        ),
    })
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
