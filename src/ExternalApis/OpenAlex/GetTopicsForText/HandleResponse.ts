import { Effect, Equal, flow } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import * as TextTopics from '../TextTopics.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(TextTopics.TextTopicsSchema)),
  Effect.mapError(error => new TextTopics.TextTopicsAreUnavailable({ cause: error })),
)
