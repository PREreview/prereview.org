import { Array, Effect, Equal, flow, Option, pipe, Schema } from 'effect'
import { Headers, HttpClientResponse } from 'effect/http'
import * as StatusCodes from '../../../StatusCodes.ts'
import {
  PeerReviewAlreadyExists,
  PeerReviewsAreInaccessible,
  PeerReviewsAreNotFound,
  PeerReviewsAreUnauthorized,
  PeerReviewsAreUnavailable,
} from '../PeerReviews.ts'

const AlreadyAddedError = Schema.Struct({ 'error-code': Schema.Literal(9021) })

const getPutCode = (response: HttpClientResponse.HttpClientResponse) =>
  pipe(
    Headers.get(response.headers, 'location'),
    Option.flatMap(location => Option.fromNullishOr(/\/peer-review\/(\d+)$/.exec(location)?.[1])),
    Option.match({
      onSome: putCode => Effect.succeed(Number(putCode)),
      onNone: () => new PeerReviewsAreUnavailable({ cause: 'No put-code in the location' }),
    }),
  )

export const HandleResponse = flow(
  HttpClientResponse.filterStatus(Equal.equals(StatusCodes.Created)),
  Effect.andThen(getPutCode),
  Effect.catchTag(
    'HttpClientError',
    Effect.fnUntraced(function* (error) {
      if (error.reason._tag !== 'StatusCodeError') {
        return yield* new PeerReviewsAreUnavailable({ cause: error })
      }

      const response = error.reason.response

      if (Array.contains([StatusCodes.Unauthorized, StatusCodes.Forbidden], response.status)) {
        return yield* new PeerReviewsAreUnauthorized({ cause: error })
      }

      if (response.status === StatusCodes.NotFound) {
        return yield* new PeerReviewsAreNotFound({ cause: error })
      }

      if (response.status !== StatusCodes.Conflict) {
        return yield* new PeerReviewsAreUnavailable({ cause: error })
      }

      const alreadyAdded = yield* Effect.option(HttpClientResponse.schemaBodyJson(AlreadyAddedError)(response))

      if (Option.isSome(alreadyAdded)) {
        return yield* new PeerReviewAlreadyExists({ cause: error })
      }

      return yield* new PeerReviewsAreInaccessible({ cause: error })
    }),
  ),
)
