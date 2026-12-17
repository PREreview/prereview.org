import { Context, Data, Effect, pipe, Scope } from 'effect'
import type { Datasets } from '../../../Datasets/index.ts'
import { type EventStore, Queries } from '../../../Events/index.ts'
import type { Prereviewers } from '../../../Prereviewers/index.ts'
import { Enrich } from './Enrich.ts'
import { type Error, type Input, Query } from './Query.ts'
import type { InvitationsToAppear } from './Types.ts'

export class DataForAuthorInviteEmailsIsUnavailable extends Data.TaggedError('DataForAuthorInviteEmailsIsUnavailable')<{
  cause?: unknown
}> {}

export type GetDataForAuthorInviteEmails = (
  datasetReviewId: Input,
) => Effect.Effect<InvitationsToAppear, Error | DataForAuthorInviteEmailsIsUnavailable | Queries.UnableToQuery>

export const GetDataForAuthorInviteEmails: Effect.Effect<
  GetDataForAuthorInviteEmails,
  never,
  Datasets | EventStore.EventStore | Prereviewers
> = Effect.gen(function* () {
  const context = yield* Effect.map(Effect.context<Datasets | Prereviewers>(), Context.omit(Scope.Scope))

  const query = yield* Queries.makeOnDemandQuery(Query)

  return (datasetReviewId: Input) =>
    pipe(
      query(datasetReviewId),
      Effect.andThen(Enrich),
      Effect.catchTag(
        ['UnableToGetPersona', 'DatasetIsNotFound', 'DatasetIsUnavailable'],
        error => new DataForAuthorInviteEmailsIsUnavailable({ cause: error }),
      ),
      Effect.provideContext(context),
      Effect.withSpan('DatasetReviews.getDataForAuthorInviteEmails', { attributes: { datasetReviewId } }),
    )
})
