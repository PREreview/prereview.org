import { Effect, Equal, flow, Match, Schema } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import { Item, ItemIsNotFound, ItemIsUnavailable, NotAnItem, NotAnItemSchema } from '../Item.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(Schema.Union([Item, NotAnItemSchema]))),
  Effect.mapError(
    flow(
      Match.value,
      Match.when({ response: { status: StatusCodes.NotFound } }, error => new ItemIsNotFound({ cause: error })),
      Match.orElse(error => new ItemIsUnavailable({ cause: error })),
    ),
  ),
  Effect.andThen(object => (object.type === 'item' ? Effect.succeed(object) : new NotAnItem({ type: object.type }))),
)
