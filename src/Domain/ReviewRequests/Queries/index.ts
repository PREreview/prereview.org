import { Context, Effect, Layer } from 'effect'
import { type EventStore, Queries, type StatefulQueries } from '../../Events/index.ts'
import { ListAllPublishedReviewRequestsForStats } from './ListAllPublishedReviewRequestsForStats.ts'
import { ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications } from './ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications.ts'

export class ReviewRequestQueries extends Context.Service<
  ReviewRequestQueries,
  {
    listAllPublishedReviewRequestsForStats: Queries.FromStatefulQuery<typeof ListAllPublishedReviewRequestsForStats>
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: Queries.FromStatefulQuery<
      typeof ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications
    >
  }
>()('ReviewRequestQueries') {}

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
    listAllPublishedReviewRequestsForStats: yield* Queries.makeStatefulQuery(ListAllPublishedReviewRequestsForStats),
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: yield* Queries.makeStatefulQuery(
      ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
    ),
  }
})

export const queriesLayer = Layer.effect(ReviewRequestQueries, makeReviewRequestQueries)
