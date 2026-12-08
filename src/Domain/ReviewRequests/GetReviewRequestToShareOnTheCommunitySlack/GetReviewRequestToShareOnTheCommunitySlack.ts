import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/index.ts'
import type { Datasets } from '../../Datasets/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type { Prereviewers } from '../../Prereviewers/index.ts'
import type { ReviewRequestSubjectHasNotBeenRecognized, UnknownReviewRequest } from '../Errors.ts'
import { Enrich } from './Enrich.ts'
import { Query } from './Query.ts'
import { ReviewRequestIsUnavailable, type ReviewRequestToShareOnTheCommunitySlack } from './Types.ts'

export type GetReviewRequestToShareOnTheCommunitySlack = (
  reviewRequestId: Uuid.Uuid,
) => Effect.Effect<
  ReviewRequestToShareOnTheCommunitySlack,
  ReviewRequestSubjectHasNotBeenRecognized | UnknownReviewRequest | ReviewRequestIsUnavailable
>

export const GetReviewRequestToShareOnTheCommunitySlack: Effect.Effect<
  GetReviewRequestToShareOnTheCommunitySlack,
  never,
  Datasets | EventStore.EventStore | Preprints | Prereviewers
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Preprints | Prereviewers>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (reviewRequestId: Uuid.Uuid) =>
    pipe(
      query(reviewRequestId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        [
          'UnableToQuery',
          'DatasetIsNotFound',
          'DatasetIsUnavailable',
          'PreprintIsNotFound',
          'PreprintIsUnavailable',
          'UnableToGetPersona',
        ],
        error => new ReviewRequestIsUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('ReviewRequests.getReviewRequestToShareOnTheCommunitySlack', {
        attributes: { reviewRequestId },
      }),
    )
})
