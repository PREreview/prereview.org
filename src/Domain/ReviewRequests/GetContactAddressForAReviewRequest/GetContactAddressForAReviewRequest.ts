import { Effect, pipe } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import {
  type ReviewRequestHasBeenPublished,
  ReviewRequestsAreUnavailable,
  type UnknownReviewRequest,
} from '../Errors.ts'
import { type ContactAddress, type Input, Query } from './Query.ts'

export type GetContactAddressForAReviewRequest = (
  input: Input,
) => Effect.Effect<ContactAddress, UnknownReviewRequest | ReviewRequestHasBeenPublished | ReviewRequestsAreUnavailable>

export const GetContactAddressForAReviewRequest: Effect.Effect<
  GetContactAddressForAReviewRequest,
  never,
  EventStore.EventStore
> = Effect.gen(function* () {
  const query = yield* Queries.makeOnDemandQuery(Query)

  return (input: Input) =>
    pipe(
      query(input),
      Effect.catchTag('UnableToQuery', error => new ReviewRequestsAreUnavailable({ cause: error })),
      Effect.withSpan('ReviewRequests.getContactAddressForAReviewRequest', { attributes: input }),
    )
})
