import { Data, Schema } from 'effect'
import { Item } from './Item.ts'

// Of the kinds of DSpace object, only these can have a handle.
export const DSpaceObject = Schema.Union([
  Item,
  Schema.Struct({ type: Schema.Literals(['collection', 'community', 'site']) }),
])

export type DSpaceObject = typeof DSpaceObject.Type

export class DSpaceObjectIsNotFound extends Data.TaggedError('DSpaceObjectIsNotFound')<{ cause?: unknown }> {}

export class DSpaceObjectIsUnavailable extends Data.TaggedError('DSpaceObjectIsUnavailable')<{ cause?: unknown }> {}
