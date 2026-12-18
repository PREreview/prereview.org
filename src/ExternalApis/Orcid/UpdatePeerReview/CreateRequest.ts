import { Effect, pipe, type Redacted, Schema } from 'effect'
import { HttpClientRequest } from 'effect/http'
import type { OrcidId } from '../../../types/index.ts'
import { OrcidApi } from '../OrcidApi.ts'
import { PeerReviewInput } from '../PeerReviews.ts'

export const CreateRequest = Effect.fnUntraced(function* (
  orcidId: OrcidId.OrcidId,
  accessToken: Redacted.Redacted,
  putCode: number,
  peerReview: PeerReviewInput,
) {
  const api = yield* OrcidApi

  const body = yield* Schema.encodeEffect(PeerReviewInput)(peerReview)

  return yield* pipe(
    HttpClientRequest.put(`${api.origin.origin}/v3.0/${orcidId}/peer-review/${putCode}`),
    HttpClientRequest.acceptJson,
    HttpClientRequest.bearerToken(accessToken),
    HttpClientRequest.bodyJson({ ...body, 'put-code': putCode }),
  )
})
