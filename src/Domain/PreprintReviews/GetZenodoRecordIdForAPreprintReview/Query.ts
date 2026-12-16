import { Array, Option, Result, Schema } from 'effect'
import { type Uuid, UuidSchema } from '../../../types/Uuid.ts'
import * as Events from '../../Events/index.ts'
import { Queries } from '../../Events/index.ts'
import * as Errors from '../Errors.ts'

export type Input = typeof Input.Type

const Input = Schema.Union([UuidSchema, Schema.Number])

export type Result = number

export type Error = Errors.PreprintReviewNotFound

const createFilter = (preprintReviewId: Input) =>
  typeof preprintReviewId === 'number' ? createImportedFilter(preprintReviewId) : createUuidFilter(preprintReviewId)

const createImportedFilter = (id: number) =>
  Events.EventFilter({ types: ['PreprintReviewImported'], predicates: { id } })

const createUuidFilter = (preprintReviewId: Uuid) =>
  Events.EventFilter({ types: ['ZenodoRecordForPreprintReviewWasCreated'], predicates: { preprintReviewId } })

const query = (events: ReadonlyArray<Events.Event>, input: Input): Result.Result<Result, Error> =>
  Result.fromOption(
    typeof input === 'number'
      ? // Imported reviews use their Zenodo record ID as their ID.
        Option.map(Array.last(Array.filter(events, Events.matches(createImportedFilter(input)))), event => event.id)
      : Option.map(Array.last(Array.filter(events, Events.matches(createUuidFilter(input)))), event => event.recordId),
    () => new Errors.PreprintReviewNotFound({}),
  )

export const Query = Queries.OnDemandQuery({
  name: 'PreprintReviews.getZenodoRecordIdForAPreprintReview.Query',
  inputSchema: Input,
  createFilter,
  query,
})
