import { Array, Result, Schema } from 'effect'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import { PrereviewIsNotFound } from '../Prereview.ts'

export type Input = typeof Input.Type

const Input = Schema.Union([UuidSchema, Schema.Number])

export type Result =
  | { readonly _tag: 'PreprintReview'; readonly id: Uuid | number }
  | { readonly _tag: 'DatasetReview'; readonly id: Uuid }

export type Error = PrereviewIsNotFound

const createFilter = (id: Input) => (typeof id === 'number' ? createImportedFilter(id) : createUuidFilter(id))

const createImportedFilter = (id: number) =>
  Events.EventFilter([
    { types: ['PreprintReviewImported'], predicates: { id } },
    { types: ['PreprintReviewWithdrawalImported'], predicates: { preprintReviewId: id } },
  ])

const createUuidFilter = (id: Uuid) =>
  Events.EventFilter([
    { types: ['UnpublishedPreprintReviewImported'], predicates: { preprintReviewId: id } },
    { types: ['DatasetReviewWasStarted'], predicates: { datasetReviewId: id } },
  ])

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result.Result<Result, Error> => {
  if (typeof input === 'number') {
    if (!Array.some(events, Events.matches(createImportedFilter(input)))) {
      return Result.fail(new PrereviewIsNotFound())
    }

    return Result.succeed({ _tag: 'PreprintReview', id: input })
  }

  const filteredEvents = Array.filter(events, Events.matches(createUuidFilter(input)))

  if (Array.some(filteredEvents, event => event._tag === 'UnpublishedPreprintReviewImported')) {
    return Result.succeed({ _tag: 'PreprintReview', id: input })
  }

  if (Array.some(filteredEvents, event => event._tag === 'DatasetReviewWasStarted')) {
    return Result.succeed({ _tag: 'DatasetReview', id: input })
  }

  return Result.fail(new PrereviewIsNotFound())
}

export const Query = Queries.OnDemandQuery({
  name: 'Prereviews.getPrereviewType.Query',
  inputSchema: Input,
  createFilter,
  query,
})
