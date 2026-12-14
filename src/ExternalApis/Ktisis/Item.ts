import { Data, Effect, Schema, SchemaTransformation } from 'effect'
import { OrcidId, Temporal } from '../../types/index.ts'

const TrimmedNonEmptyStringSchema = Schema.String.pipe(
  Schema.decodeTo(Schema.NonEmptyString, SchemaTransformation.trim()),
)

export class Item extends Schema.Class<Item>('Item')({
  type: Schema.Literal('item'),
  handle: Schema.String,
  withdrawn: Schema.Boolean,
  metadata: Schema.Struct({
    'cris.virtual.orcid': Schema.Array(
      Schema.Struct({
        value: Schema.Union([OrcidId.OrcidIdSchema, Schema.Literal('#PLACEHOLDER_PARENT_METADATA_VALUE#')]),
      }),
    ).pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
    'dc.contributor.author': Schema.Array(Schema.Struct({ value: TrimmedNonEmptyStringSchema })).pipe(
      Schema.withDecodingDefaultKey(Effect.succeed([])),
    ),
    'dc.date.issued': Schema.Array(
      Schema.Struct({
        value: Schema.Union([
          Schema.FiniteFromString.check(Schema.isInt()),
          Temporal.PlainDateSchema,
          Temporal.PlainYearMonthSchema,
        ]),
      }),
    ).pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
    'dc.description.abstract': Schema.Array(Schema.Struct({ value: TrimmedNonEmptyStringSchema })).pipe(
      Schema.withDecodingDefaultKey(Effect.succeed([])),
    ),
    'dc.title': Schema.Array(Schema.Struct({ value: TrimmedNonEmptyStringSchema })).pipe(
      Schema.withDecodingDefaultKey(Effect.succeed([])),
    ),
    'dc.type': Schema.Array(Schema.Struct({ value: Schema.String })).pipe(
      Schema.withDecodingDefaultKey(Effect.succeed([])),
    ),
  }),
}) {}

// Handles can also identify communities, collections and the site itself.
export const NotAnItemSchema = Schema.Struct({ type: Schema.Literals(['collection', 'community', 'site']) })

export class NotAnItem extends Data.TaggedError('NotAnItem')<typeof NotAnItemSchema.Type> {}

export class ItemIsNotFound extends Data.TaggedError('ItemIsNotFound')<{ cause?: unknown }> {}

export class ItemIsUnavailable extends Data.TaggedError('ItemIsUnavailable')<{ cause?: unknown }> {}
