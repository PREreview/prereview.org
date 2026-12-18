import { Array, Effect, Equal, flow } from 'effect'
import { HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import {
  PeerReviewIsNotFound,
  PeerReviewsAreInaccessible,
  PeerReviewsAreUnauthorized,
  PeerReviewsAreUnavailable,
} from '../PeerReviews.ts'

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.NoContent)),
  Effect.asVoid,
  Effect.catchTag(
    'HttpClientError',
    Effect.fnUntraced(function* (error) {
      if (error.reason._tag !== 'StatusCodeError') {
        return yield* new PeerReviewsAreUnavailable({ cause: error })
      }

      const status = error.reason.response.status

      if (Array.contains([StatusCodes.Unauthorized, StatusCodes.Forbidden], status)) {
        return yield* new PeerReviewsAreUnauthorized({ cause: error })
      }

      if (status === StatusCodes.NotFound) {
        return yield* new PeerReviewIsNotFound({ cause: error })
      }

      if (status === StatusCodes.Conflict) {
        return yield* new PeerReviewsAreInaccessible({ cause: error })
      }

      return yield* new PeerReviewsAreUnavailable({ cause: error })
    }),
  ),
)
