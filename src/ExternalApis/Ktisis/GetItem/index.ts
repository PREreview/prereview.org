import { Effect, pipe } from 'effect'
import { HttpClient } from 'effect/http'
import * as Item from '../Item.ts'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const GetItem = (id: string) =>
  pipe(
    CreateRequest(id),
    HttpClient.execute,
    Effect.andThen(HandleResponse),
    Effect.catchTag('HttpClientError', error => new Item.ItemIsUnavailable({ cause: error })),
    Effect.tapErrorTag('ItemIsUnavailable', error =>
      Effect.logError('Failed to get item from Ktisis').pipe(Effect.annotateLogs({ error })),
    ),
    Effect.withSpan('Ktisis.getItem', { attributes: { id } }),
  )
