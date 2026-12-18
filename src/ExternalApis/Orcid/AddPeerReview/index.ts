import { Effect, flow } from 'effect'
import { HttpClient } from 'effect/http'
import { PeerReviewsAreUnavailable } from '../PeerReviews.ts'
import { CreateRequest } from './CreateRequest.ts'
import { HandleResponse } from './HandleResponse.ts'

export const AddPeerReview = flow(
  CreateRequest,
  Effect.andThen(HttpClient.execute),
  Effect.andThen(HandleResponse),
  Effect.catchTag(['HttpBodyError', 'HttpClientError'], error => new PeerReviewsAreUnavailable({ cause: error })),
  Effect.withSpan('Orcid.addPeerReview'),
)
