import { Array, Result, type Types } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type NextExpectedCommand = 'ChoosePersona' | 'PublishReviewRequest'

const createFilter = ({ reviewRequestId }: Input) =>
  Events.EventFilter({
    types: [
      'ReviewRequestForAPreprintWasStarted',
      'ReviewRequestForADatasetWasStarted',
      'PersonaForAReviewRequestWasChosen',
      'ReviewRequestWasPublished',
      'ReviewRequestByAPrereviewerWasImported',
    ],
    predicates: { reviewRequestId },
  })

export interface Input {
  reviewRequestId: Uuid.Uuid
}

export type Result = Result.Result<
  NextExpectedCommand,
  Errors.UnknownReviewRequest | Errors.ReviewRequestHasBeenPublished
>

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result =>
  Result.gen(function* () {
    const filter = createFilter(input)

    const filteredEvents = Array.filter(events, Events.matches(filter))

    if (hasEvent(filteredEvents, 'ReviewRequestByAPrereviewerWasImported')) {
      return yield* Result.fail(
        new Errors.ReviewRequestHasBeenPublished({ cause: 'ReviewRequestByAPrereviewerWasImported event found' }),
      )
    }

    if (!hasEvent(filteredEvents, 'ReviewRequestForAPreprintWasStarted', 'ReviewRequestForADatasetWasStarted')) {
      return yield* Result.fail(new Errors.UnknownReviewRequest({ cause: 'no started event found' }))
    }

    if (hasEvent(filteredEvents, 'ReviewRequestWasPublished')) {
      return yield* Result.fail(
        new Errors.ReviewRequestHasBeenPublished({ cause: 'ReviewRequestWasPublished event found' }),
      )
    }

    if (!hasEvent(filteredEvents, 'PersonaForAReviewRequestWasChosen')) {
      return 'ChoosePersona'
    }

    return 'PublishReviewRequest'
  })

export const GetNextExpectedCommandForAUserOnAReviewRequest = Queries.OnDemandQuery({
  name: 'ReviewRequestQueries.getNextExpectedCommandForAUserOnAReviewRequest',
  createFilter,
  query,
})

function hasEvent<T extends Events.Event>(events: ReadonlyArray<T>, ...tags: ReadonlyArray<Types.Tags<T>>): boolean {
  return Array.some(events, hasTag(...tags))
}

function hasTag<Tag extends Types.Tags<T>, T extends { _tag: string }>(...tags: ReadonlyArray<Tag>) {
  return (tagged: T): tagged is Types.ExtractTag<T, Tag> => Array.contains(tags, tagged._tag)
}
