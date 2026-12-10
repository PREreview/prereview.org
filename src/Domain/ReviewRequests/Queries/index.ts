import { Context, Effect, Layer } from 'effect'
import { type EventStore, Queries, type StatefulQueries } from '../../Events/index.ts'
import { DoesAPreprintHaveAReviewRequest } from './DoesAPreprintHaveAReviewRequest.ts'
import { FindReviewRequestsNeedingCategorization } from './FindReviewRequestsNeedingCategorization.ts'
import { GetNextExpectedCommandForAUserOnAReviewRequest } from './GetNextExpectedCommandForAUserOnAReviewRequest.ts'
import { GetReceivedReviewRequest } from './GetReceivedReviewRequest.ts'
import { ListAllPublishedReviewRequestsForStats } from './ListAllPublishedReviewRequestsForStats.ts'
import { ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications } from './ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications.ts'

export class ReviewRequestQueries extends Context.Service<
  ReviewRequestQueries,
  {
    doesAPreprintHaveAReviewRequest: Queries.FromStatefulQuery<typeof DoesAPreprintHaveAReviewRequest>
    getNextExpectedCommandForAUserOnAReviewRequest: Queries.FromOnDemandQuery<
      typeof GetNextExpectedCommandForAUserOnAReviewRequest
    >
    getReceivedReviewRequest: Queries.FromOnDemandQuery<typeof GetReceivedReviewRequest>
    findReviewRequestsNeedingCategorization: Queries.FromOnDemandQuery<typeof FindReviewRequestsNeedingCategorization>
    listAllPublishedReviewRequestsForStats: Queries.FromStatefulQuery<typeof ListAllPublishedReviewRequestsForStats>
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: Queries.FromStatefulQuery<
      typeof ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications
    >
  }
>()('ReviewRequestQueries') {}

export const doesAPreprintHaveAReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestQueries.Service)['doesAPreprintHaveAReviewRequest']>
) => ReviewRequestQueries.use(service => service.doesAPreprintHaveAReviewRequest(...args))

export const getNextExpectedCommandForAUserOnAReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestQueries.Service)['getNextExpectedCommandForAUserOnAReviewRequest']>
) => ReviewRequestQueries.use(service => service.getNextExpectedCommandForAUserOnAReviewRequest(...args))

export const getReceivedReviewRequest = (
  ...args: Parameters<(typeof ReviewRequestQueries.Service)['getReceivedReviewRequest']>
) => ReviewRequestQueries.use(service => service.getReceivedReviewRequest(...args))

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

export type { NextExpectedCommand } from './GetNextExpectedCommandForAUserOnAReviewRequest.ts'
export type { ReceivedReviewRequest } from './GetReceivedReviewRequest.ts'
export { ReviewRequestForStats } from './ListAllPublishedReviewRequestsForStats.ts'

const makeReviewRequestQueries: Effect.Effect<
  typeof ReviewRequestQueries.Service,
  never,
  EventStore.EventStore | StatefulQueries.StatefulQueries
> = Effect.gen(function* () {
  return {
    doesAPreprintHaveAReviewRequest: yield* Queries.makeStatefulQuery(DoesAPreprintHaveAReviewRequest),
    getNextExpectedCommandForAUserOnAReviewRequest: yield* Queries.makeOnDemandQuery(
      GetNextExpectedCommandForAUserOnAReviewRequest,
    ),
    getReceivedReviewRequest: yield* Queries.makeOnDemandQuery(GetReceivedReviewRequest),
    findReviewRequestsNeedingCategorization: yield* Queries.makeOnDemandQuery(FindReviewRequestsNeedingCategorization),
    listAllPublishedReviewRequestsForStats: yield* Queries.makeStatefulQuery(ListAllPublishedReviewRequestsForStats),
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: yield* Queries.makeStatefulQuery(
      ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
    ),
  }
})

export const queriesLayer = Layer.effect(ReviewRequestQueries, makeReviewRequestQueries)
