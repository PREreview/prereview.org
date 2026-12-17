import { Effect, Equal, flow, Match } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import {
  PeerReviews,
  PeerReviewsAreInaccessible,
  PeerReviewsAreNotFound,
  PeerReviewsAreUnauthorized,
  PeerReviewsAreUnavailable,
} from '../PeerReviews.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.OK)),
  Effect.andThen(HttpClientResponse.schemaBodyJson(PeerReviews)),
  Effect.mapError(
    flow(
      Match.value,
      Match.when(
        {
          response: {
            status: (status: number) => status === StatusCodes.Unauthorized || status === StatusCodes.Forbidden,
          },
        },
        error => new PeerReviewsAreUnauthorized({ cause: error }),
      ),
      Match.when({ response: { status: StatusCodes.NotFound } }, error => new PeerReviewsAreNotFound({ cause: error })),
      Match.when(
        { response: { status: StatusCodes.Conflict } },
        error => new PeerReviewsAreInaccessible({ cause: error }),
      ),
      Match.orElse(error => new PeerReviewsAreUnavailable({ cause: error })),
    ),
  ),
)
