import { Data, Schema } from 'effect'
import { Name } from '../../types/index.ts'

export type TextTopics = typeof TextTopicsSchema.Type

export const TextTopicsSchema = Schema.Struct({
  topics: Schema.Array(
    Schema.Struct({
      id: Schema.URLFromString,
      display_name: Name.NameSchema,
      subfield: Schema.Struct({
        id: Schema.URLFromString,
        display_name: Name.NameSchema,
      }),
      field: Schema.Struct({
        id: Schema.URLFromString,
        display_name: Name.NameSchema,
      }),
      domain: Schema.Struct({
        id: Schema.URLFromString,
        display_name: Name.NameSchema,
      }),
    }),
  ),
})

export class TextTopicsAreUnavailable extends Data.TaggedError('TextTopicsAreUnavailable')<{ cause?: unknown }> {}
