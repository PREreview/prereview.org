import { Array, Match, Result, type Types } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import type * as Datasets from '../../Datasets/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import type * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'

export type ReceivedReviewRequest = ReceivedReviewRequestForAPreprint | ReceivedReviewRequestForADataset

export interface ReceivedReviewRequestForAPreprint {
  _tag: 'ReceivedReviewRequestForAPreprint'
  preprintId: Preprints.IndeterminatePreprintId
  id: Uuid.Uuid
}

export interface ReceivedReviewRequestForADataset {
  _tag: 'ReceivedReviewRequestForADataset'
  datasetId: Datasets.DatasetId
  id: Uuid.Uuid
}

export interface Input {
  reviewRequestId: Uuid.Uuid
}

export type Result = Result.Result<
  ReceivedReviewRequest,
  Errors.ReviewRequestHasBeenAccepted | Errors.ReviewRequestHasBeenRejected | Errors.UnknownReviewRequest
>

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasReceived',
      'ReviewRequestForADatasetWasReceived',
      'ReviewRequestWasAccepted',
      'ReviewRequestWasRejected',
    ],
    predicates: { reviewRequestId },
  })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(input)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    const received = yield* Result.fromOption(
      Array.findLast(
        filteredEvents,
        hasTag('ReviewRequestForAPreprintWasReceived', 'ReviewRequestForADatasetWasReceived'),
      ),
      () => new Errors.UnknownReviewRequest({}),
    )

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasAccepted'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenAccepted({}))
    }

    if (Array.some(filteredEvents, hasTag('ReviewRequestWasRejected'))) {
      return yield* Result.fail(new Errors.ReviewRequestHasBeenRejected({}))
    }

    return Match.valueTags(received, {
      ReviewRequestForAPreprintWasReceived: (received): ReceivedReviewRequest => ({
        _tag: 'ReceivedReviewRequestForAPreprint',
        preprintId: received.preprintId,
        id: received.reviewRequestId,
      }),
      ReviewRequestForADatasetWasReceived: (received): ReceivedReviewRequest => ({
        _tag: 'ReceivedReviewRequestForADataset',
        datasetId: received.datasetId,
        id: received.reviewRequestId,
      }),
    })
  })

export const GetReceivedReviewRequest = Queries.OnDemandQuery({
  name: 'ReviewRequestQueries.getReceivedReviewRequest',
  createFilter,
  query,
})

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
