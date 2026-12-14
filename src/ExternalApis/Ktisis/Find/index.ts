import { Effect, pipe } from 'effect'
import { HttpClient } from 'effect/http'
import { DSpaceObjectIsUnavailable } from '../DSpaceObject.ts'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const Find = (handle: string) =>
  pipe(
    CreateRequest(handle),
    HttpClient.execute,
    Effect.andThen(HandleResponse),
    Effect.catchTag('HttpClientError', error => new DSpaceObjectIsUnavailable({ cause: error })),
    Effect.tapErrorTag('DSpaceObjectIsUnavailable', error =>
      Effect.logError('Failed to find object in Ktisis').pipe(Effect.annotateLogs({ error })),
    ),
    Effect.withSpan('Ktisis.find', { attributes: { handle } }),
    Effect.updateService(HttpClient.HttpClient, HttpClient.followRedirects(1)),
  )
