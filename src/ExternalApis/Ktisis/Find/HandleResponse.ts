import { Effect, Equal, flow, Match } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import { DSpaceObject, DSpaceObjectIsNotFound, DSpaceObjectIsUnavailable } from '../DSpaceObject.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(DSpaceObject)),
  Effect.mapError(
    flow(
      Match.value,
      Match.when({ response: { status: StatusCodes.NotFound } }, error => new DSpaceObjectIsNotFound({ cause: error })),
      Match.orElse(error => new DSpaceObjectIsUnavailable({ cause: error })),
    ),
  ),
)
