import { Effect, pipe, type Redacted } from 'effect'
import { HttpClientRequest } from 'effect/http'
import type { OrcidId } from '../../../types/index.ts'
import { OrcidApi } from '../OrcidApi.ts'

export const CreateRequest = Effect.fnUntraced(function* (orcidId: OrcidId.OrcidId, accessToken: Redacted.Redacted) {
  const api = yield* OrcidApi

  return pipe(
    HttpClientRequest.get(`${api.origin.origin}/v3.0/${orcidId}/peer-reviews`),
    HttpClientRequest.acceptJson,
    HttpClientRequest.bearerToken(accessToken),
    HttpClientRequest.setHeader('Cache-Control', 'no-store'),
  )
})
