import { Effect, Equal, flow, Match } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import { Item, ItemIsNotFound, ItemIsUnavailable } from '../Item.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(Item)),
  Effect.mapError(
    flow(
      Match.value,
      Match.when({ response: { status: StatusCodes.NotFound } }, error => new ItemIsNotFound({ cause: error })),
      Match.orElse(error => new ItemIsUnavailable({ cause: error })),
    ),
  ),
)
