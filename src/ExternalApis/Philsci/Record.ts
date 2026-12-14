import { Data, Schema, SchemaTransformation } from 'effect'
import { Temporal } from '../../types/index.ts'

const TrimmedNonEmptyStringSchema = Schema.String.pipe(
  Schema.decodeTo(Schema.NonEmptyString, SchemaTransformation.trim()),
)

const SetSpecSchema = Schema.String.check(Schema.isPattern(/^[0-9A-Fa-f]+(?::[0-9A-Fa-f]+)*$/)).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({
      decode: setSpec =>
        setSpec
          .split(':')
          .map(part => Buffer.from(part, 'hex').toString('utf8'))
          .join(':'),
      encode: setSpec =>
        setSpec
          .split(':')
          .map(part => Buffer.from(part, 'utf8').toString('hex').toUpperCase())
          .join(':'),
    }),
  ),
)

const HeaderSchema = Schema.Struct({
  datestamp: Temporal.InstantSchema,
  setSpecs: Schema.Array(SetSpecSchema),
})

const ModsSchema = Schema.Struct({
  title: TrimmedNonEmptyStringSchema,
  names: Schema.Array(
    Schema.Struct({
      given: Schema.optionalKey(TrimmedNonEmptyStringSchema),
      family: Schema.optionalKey(TrimmedNonEmptyStringSchema),
      roles: Schema.Array(Schema.String),
    }),
  ),
  abstract: Schema.optionalKey(TrimmedNonEmptyStringSchema),
  dateIssued: Schema.optionalKey(
    Schema.Union([
      Schema.FiniteFromString.check(Schema.isInt()),
      Temporal.PlainDateSchema,
      Temporal.PlainYearMonthSchema,
    ]),
  ),
})

export class Record extends Schema.TaggedClass<Record>()('Record', {
  header: HeaderSchema,
  metadata: ModsSchema,
}) {}

export class DeletedRecord extends Schema.TaggedClass<DeletedRecord>()('DeletedRecord', {
  header: HeaderSchema,
}) {}

export const RecordSchema = Schema.Union([Record, DeletedRecord])

export class IdDoesNotExist extends Data.TaggedError('IdDoesNotExist')<{ message: string }> {}

export class OaiPmhError extends Data.TaggedError('OaiPmhError')<{ code: string; message: string }> {}
