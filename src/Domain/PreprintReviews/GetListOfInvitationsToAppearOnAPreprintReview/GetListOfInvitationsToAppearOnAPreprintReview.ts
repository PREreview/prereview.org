import { Context, Data, Effect, pipe, Scope } from 'effect'
import { type EventStore, Queries } from '../../Events/index.ts'
import type { Preprints } from '../../Preprints/index.ts'
import type { Prereviewers } from '../../Prereviewers/index.ts'
import { Enrich } from './Enrich.ts'
import { type Error, type Input, Query } from './Query.ts'
import type { InvitationsToAppear } from './Types.ts'

export class InvitationsToAppearAreUnavailable extends Data.TaggedError('InvitationsToAppearAreUnavailable')<{
  cause?: unknown
}> {}

export type GetListOfInvitationsToAppearOnAPreprintReview = (
  preprintReviewId: Input,
) => Effect.Effect<InvitationsToAppear, Error | InvitationsToAppearAreUnavailable | Queries.UnableToQuery>

export const GetListOfInvitationsToAppearOnAPreprintReview: Effect.Effect<
  GetListOfInvitationsToAppearOnAPreprintReview,
  never,
  EventStore.EventStore | Preprints | Prereviewers
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Preprints | Prereviewers>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (preprintReviewId: Input) =>
    pipe(
      query(preprintReviewId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['UnableToGetPersona', 'PreprintIsNotFound', 'PreprintIsUnavailable', 'PreprintTitleIsUnavailable'],
        error => new InvitationsToAppearAreUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('PreprintReviews.getListOfInvitationsToAppearOnAPreprintReview', {
        attributes: { preprintReviewId },
      }),
    )
})
