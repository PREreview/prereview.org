import { Context, Effect, pipe, Scope } from 'effect'
import type { Uuid } from '../../../types/Uuid.ts'
import type { DatasetReviewQueries } from '../../DatasetReviews/index.ts'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { PreprintReviews } from '../../PreprintReviews/index.ts'
import { Enrich } from './Enrich.ts'
import { type InvitationNotFound, Query } from './Query.ts'
import { type ReviewForInvitation, ReviewIsNotFound, ReviewIsUnavailable } from './Types.ts'

export type GetReviewForInvitation = (
  invitationId: Uuid,
) => Effect.Effect<ReviewForInvitation, InvitationNotFound | ReviewIsNotFound | ReviewIsUnavailable>

export const GetReviewForInvitation: Effect.Effect<
  GetReviewForInvitation,
  never,
  DatasetReviewQueries | EventStore.EventStore | PreprintReviews
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<DatasetReviewQueries | PreprintReviews>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (invitationId: Uuid) =>
    pipe(
      query(invitationId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['DatasetReviewHasNotBeenPublished', 'UnknownDatasetReview', 'PrereviewIsNotFound', 'PrereviewWasRemoved'],
        error => new ReviewIsNotFound({ cause: error }),
      ),
      Effect.catchTag(
        ['DatasetReviewIsUnavailable', 'PrereviewIsUnavailable', 'UnableToQuery'],
        error => new ReviewIsUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('AuthorInvites.getReviewForInvitation', { attributes: { invitationId } }),
    )
})
