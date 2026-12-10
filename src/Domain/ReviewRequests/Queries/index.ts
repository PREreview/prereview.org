import { Context, Effect, Layer } from 'effect'
import { type EventStore, Queries, type StatefulQueries } from '../../Events/index.ts'
import { FindReviewRequestsNeedingCategorization } from './FindReviewRequestsNeedingCategorization.ts'
import { ListAllPublishedReviewRequestsForStats } from './ListAllPublishedReviewRequestsForStats.ts'
import { ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications } from './ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications.ts'

export class ReviewRequestQueries extends Context.Service<
  ReviewRequestQueries,
  {
    findReviewRequestsNeedingCategorization: Queries.FromOnDemandQuery<typeof FindReviewRequestsNeedingCategorization>
    listAllPublishedReviewRequestsForStats: Queries.FromStatefulQuery<typeof ListAllPublishedReviewRequestsForStats>
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: Queries.FromStatefulQuery<
      typeof ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications
    >
  }
>()('ReviewRequestQueries') {}

export const findReviewRequestsNeedingCategorization = (
  ...args: Parameters<(typeof ReviewRequestQueries.Service)['findReviewRequestsNeedingCategorization']>
) => ReviewRequestQueries.use(service => service.findReviewRequestsNeedingCategorization(...args))

export const listAllPublishedReviewRequestsForStats = (
  ...args: Parameters<(typeof ReviewRequestQueries.Service)['listAllPublishedReviewRequestsForStats']>
) => ReviewRequestQueries.use(service => service.listAllPublishedReviewRequestsForStats(...args))

export const listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications = (
  ...args: Parameters<
    (typeof ReviewRequestQueries.Service)['listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications']
  >
) =>
  ReviewRequestQueries.use(service =>
    service.listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications(...args),
  )

export { ReviewRequestForStats } from './ListAllPublishedReviewRequestsForStats.ts'

const makeReviewRequestQueries: Effect.Effect<
  typeof ReviewRequestQueries.Service,
  never,
  EventStore.EventStore | StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  return {
    findReviewRequestsNeedingCategorization: yield* Queries.makeOnDemandQuery(FindReviewRequestsNeedingCategorization),
    listAllPublishedReviewRequestsForStats: yield* Queries.makeStatefulQuery(ListAllPublishedReviewRequestsForStats),
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: yield* Queries.makeStatefulQuery(
      ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
    ),
  }
})

export const queriesLayer = Layer.effect(ReviewRequestQueries, makeReviewRequestQueries)
