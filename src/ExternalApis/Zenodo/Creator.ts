import { Schema } from 'effect'

export type Creator = typeof Creator.Type

export const Creator = Schema.StructWithRest(
  Schema.Struct({
    person_or_org: Schema.StructWithRest(
      Schema.Struct({
        type: Schema.Literals(['personal', 'organizational']),
        family_name: Schema.optionalKey(Schema.String),
        identifiers: Schema.optionalKey(
          Schema.Array(
            Schema.StructWithRest(Schema.Struct({ scheme: Schema.String, identifier: Schema.String }), [
              Schema.JsonObject,
            ]),
          ),
        ),
      }),
      [Schema.JsonObject],
    ),
  }),
  [Schema.JsonObject],
)
