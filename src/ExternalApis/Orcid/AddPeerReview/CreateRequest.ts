import { Effect, pipe, type Redacted } from 'effect'
import { HttpClientRequest } from 'effect/http'
import type { OrcidId } from '../../../types/index.ts'
import { OrcidApi } from '../OrcidApi.ts'
import { PeerReviewInput } from '../PeerReviews.ts'

export const CreateRequest = Effect.fnUntraced(function* (
  orcidId: OrcidId.OrcidId,
  accessToken: Redacted.Redacted,
  peerReview: PeerReviewInput,
) {
  const api = yield* OrcidApi

  return yield* pipe(
    HttpClientRequest.post(`${api.origin.origin}/v3.0/${orcidId}/peer-review`),
    HttpClientRequest.acceptJson,
    HttpClientRequest.bearerToken(accessToken),
    HttpClientRequest.schemaBodyJson(PeerReviewInput)(peerReview),
  )
})
