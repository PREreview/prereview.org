import { Effect, pipe } from 'effect'
import { HttpClient } from 'effect/http'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const GetRecord = (eprintId: number) =>
  pipe(
    CreateRequest(eprintId),
    HttpClient.execute,
    Effect.andThen(HandleResponse),
    Effect.withSpan('Philsci.getRecord', { attributes: { eprintId } }),
  )
