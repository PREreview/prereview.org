import { Effect, identity, Option, pipe } from 'effect'
import { HttpClientRequest } from 'effect/http'
import { OrcidApi } from '../OrcidApi.ts'

export const CreateRequest = Effect.fnUntraced(function* (
  query: string,
  { start, rows }: { readonly start: number; readonly rows: number },
) {
  const api = yield* OrcidApi

  return pipe(
    HttpClientRequest.get(`${api.origin.origin}/v3.0/search/`),
    HttpClientRequest.setUrlParams({ q: query, start: start.toString(), rows: rows.toString() }),
    HttpClientRequest.acceptJson,
    Option.match(api.token, { onSome: token => HttpClientRequest.bearerToken(token), onNone: () => identity }),
  )
})
