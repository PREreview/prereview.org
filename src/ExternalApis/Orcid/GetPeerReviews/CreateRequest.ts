import { Effect, identity, Option, pipe, type Redacted, UndefinedOr } from 'effect'
import { HttpClientRequest } from 'effect/http'
import type { OrcidId } from '../../../types/index.ts'
import { OrcidApi } from '../OrcidApi.ts'

export const CreateRequest = Effect.fnUntraced(function* (orcidId: OrcidId.OrcidId, accessToken?: Redacted.Redacted) {
  const api = yield* OrcidApi

  return pipe(
    HttpClientRequest.get(`${api.origin.origin}/v3.0/${orcidId}/peer-reviews`),
    HttpClientRequest.acceptJson,
    UndefinedOr.match(accessToken ?? Option.getOrUndefined(api.token), {
      onDefined: token => HttpClientRequest.bearerToken(token),
      onUndefined: () => identity,
    }),
    HttpClientRequest.setHeader('Cache-Control', 'no-store'),
  )
})
