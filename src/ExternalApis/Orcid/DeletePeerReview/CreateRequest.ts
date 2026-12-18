import { Effect, pipe, type Redacted } from 'effect'
import { HttpClientRequest } from 'effect/http'
import type { OrcidId } from '../../../types/index.ts'
import { OrcidApi } from '../OrcidApi.ts'

export const CreateRequest = Effect.fnUntraced(function* (
  orcidId: OrcidId.OrcidId,
  accessToken: Redacted.Redacted,
  putCode: number,
) {
  const api = yield* OrcidApi

  return pipe(
    HttpClientRequest.delete(`${api.origin.origin}/v3.0/${orcidId}/peer-review/${putCode}`),
    HttpClientRequest.acceptJson,
    HttpClientRequest.bearerToken(accessToken),
  )
})
