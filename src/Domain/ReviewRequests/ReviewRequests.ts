import { Context, Effect, Layer, pipe } from 'effect'
import { AcceptReviewRequest } from './AcceptReviewRequest/index.ts'
import { CategorizeReviewRequest } from './CategorizeReviewRequest/index.ts'
import { ChoosePersona } from './ChoosePersona/index.ts'
import { DoesADatasetHaveAReviewRequest } from './DoesADatasetHaveAReviewRequest/index.ts'
import { DoesAPreprintHaveAReviewRequest } from './DoesAPreprintHaveAReviewRequest/index.ts'
import { DoesAReviewRequestNeedADecisionOnReviewNotifications } from './DoesAReviewRequestNeedADecisionOnReviewNotifications/index.ts'
import { FindReviewRequestByAPrereviewer } from './FindReviewRequestByAPrereviewer/index.ts'
import { FindReviewRequestsNeedingCategorization } from './FindReviewRequestsNeedingCategorization/index.ts'
import { GetContactAddressForAReviewRequest } from './GetContactAddressForAReviewRequest/index.ts'
import { GetFiveMostRecent } from './GetFiveMostRecent/index.ts'
import { GetNextExpectedCommandForAUserOnAReviewRequest } from './GetNextExpectedCommandForAUserOnAReviewRequest/index.ts'
import { GetPersonaChoice } from './GetPersonaChoice/index.ts'
import { GetReceivedReviewRequest } from './GetReceivedReviewRequest/index.ts'
import { GetReviewRequestReadyToBePublished } from './GetReviewRequestReadyToBePublished/index.ts'
import { GetReviewRequestToAcknowledge } from './GetReviewRequestToAcknowledge/index.ts'
import { GetReviewRequestToCategorize } from './GetReviewRequestToCategorize/index.ts'
import { GetReviewRequestToShareOnTheCommunitySlack } from './GetReviewRequestToShareOnTheCommunitySlack/index.ts'
import { HasReviewRequestBeenPublished } from './HasReviewRequestBeenPublished/index.ts'
import { ListAllPublishedReviewRequestsForStats } from './ListAllPublishedReviewRequestsForStats/index.ts'
import { ListForPrereviewer } from './ListForPrereviewer/index.ts'
import { ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications } from './ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications/index.ts'
import { PublishReviewRequest } from './PublishReviewRequest/index.ts'
import { ReceiveReviewRequest } from './ReceiveReviewRequest/index.ts'
import { RecognizeReviewRequestSubject } from './RecognizeReviewRequestSubject/index.ts'
import { RecordEmailSentToAcknowledgeReviewRequest } from './RecordEmailSentToAcknowledgeReviewRequest/index.ts'
import { RecordFailureToCategorizeReviewRequest } from './RecordFailureToCategorizeReviewRequest/index.ts'
import { RecordReviewRequestSharedOnTheCommunitySlack } from './RecordReviewRequestSharedOnTheCommunitySlack/index.ts'
import { RejectReviewRequest } from './RejectReviewRequest/index.ts'
import { Search } from './Search/index.ts'
import { StartReviewRequest } from './StartReviewRequest/index.ts'
import { WithdrawReviewRequest } from './WithdrawReviewRequest/index.ts'

export class ReviewRequests extends Context.Service<
  ReviewRequests,
  {
    acceptReviewRequest: AcceptReviewRequest
    categorizeReviewRequest: CategorizeReviewRequest
    choosePersona: ChoosePersona
    doesADatasetHaveAReviewRequest: DoesADatasetHaveAReviewRequest
    doesAPreprintHaveAReviewRequest: DoesAPreprintHaveAReviewRequest
    doesAReviewRequestNeedADecisionOnReviewNotifications: DoesAReviewRequestNeedADecisionOnReviewNotifications
    findReviewRequestByAPrereviewer: FindReviewRequestByAPrereviewer
    findReviewRequestsNeedingCategorization: FindReviewRequestsNeedingCategorization
    getContactAddressForAReviewRequest: GetContactAddressForAReviewRequest
    getFiveMostRecent: GetFiveMostRecent
    getNextExpectedCommandForAUserOnAReviewRequest: GetNextExpectedCommandForAUserOnAReviewRequest
    getPersonaChoice: GetPersonaChoice
    getReceivedReviewRequest: GetReceivedReviewRequest
    getReviewRequestReadyToBePublished: GetReviewRequestReadyToBePublished
    getReviewRequestToAcknowledge: GetReviewRequestToAcknowledge
    getReviewRequestToCategorize: GetReviewRequestToCategorize
    getReviewRequestToShareOnTheCommunitySlack: GetReviewRequestToShareOnTheCommunitySlack
    hasReviewRequestBeenPublished: HasReviewRequestBeenPublished
    listAllPublishedReviewRequestsForStats: ListAllPublishedReviewRequestsForStats
    listForPrereviewer: ListForPrereviewer
    listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications: ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications
    receiveReviewRequest: ReceiveReviewRequest
    recognizeReviewRequestSubject: RecognizeReviewRequestSubject
    publishReviewRequest: PublishReviewRequest
    recordEmailSentToAcknowledgeReviewRequest: RecordEmailSentToAcknowledgeReviewRequest
    recordFailureToCategorizeReviewRequest: RecordFailureToCategorizeReviewRequest
    recordReviewRequestSharedOnTheCommunitySlack: RecordReviewRequestSharedOnTheCommunitySlack
    rejectReviewRequest: RejectReviewRequest
    startReviewRequest: StartReviewRequest
    withdrawReviewRequest: WithdrawReviewRequest
    search: Search
  }
>()('ReviewRequests') {
  static readonly acceptReviewRequest = (...args: Parameters<(typeof ReviewRequests.Service)['acceptReviewRequest']>) =>
    ReviewRequests.use(service => service.acceptReviewRequest(...args))

  static readonly categorizeReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['categorizeReviewRequest']>
  ) => ReviewRequests.use(service => service.categorizeReviewRequest(...args))

  static readonly choosePersona = (...args: Parameters<(typeof ReviewRequests.Service)['choosePersona']>) =>
    ReviewRequests.use(service => service.choosePersona(...args))

  static readonly doesADatasetHaveAReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['doesADatasetHaveAReviewRequest']>
  ) => ReviewRequests.use(service => service.doesADatasetHaveAReviewRequest(...args))

  static readonly doesAPreprintHaveAReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['doesAPreprintHaveAReviewRequest']>
  ) => ReviewRequests.use(service => service.doesAPreprintHaveAReviewRequest(...args))

  static readonly doesAReviewRequestNeedADecisionOnReviewNotifications = (
    ...args: Parameters<(typeof ReviewRequests.Service)['doesAReviewRequestNeedADecisionOnReviewNotifications']>
  ) => ReviewRequests.use(service => service.doesAReviewRequestNeedADecisionOnReviewNotifications(...args))

  static readonly findReviewRequestByAPrereviewer = (
    ...args: Parameters<(typeof ReviewRequests.Service)['findReviewRequestByAPrereviewer']>
  ) => ReviewRequests.use(service => service.findReviewRequestByAPrereviewer(...args))

  static readonly findReviewRequestsNeedingCategorization = ReviewRequests.use(
    service => service.findReviewRequestsNeedingCategorization,
  )

  static readonly getFiveMostRecent = ReviewRequests.use(service => service.getFiveMostRecent)

  static readonly getContactAddressForAReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getContactAddressForAReviewRequest']>
  ) => ReviewRequests.use(service => service.getContactAddressForAReviewRequest(...args))

  static readonly getNextExpectedCommandForAUserOnAReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getNextExpectedCommandForAUserOnAReviewRequest']>
  ) => ReviewRequests.use(service => service.getNextExpectedCommandForAUserOnAReviewRequest(...args))

  static readonly getPersonaChoice = (...args: Parameters<(typeof ReviewRequests.Service)['getPersonaChoice']>) =>
    ReviewRequests.use(service => service.getPersonaChoice(...args))

  static readonly getReceivedReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReceivedReviewRequest']>
  ) => ReviewRequests.use(service => service.getReceivedReviewRequest(...args))

  static readonly getReviewRequestReadyToBePublished = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestReadyToBePublished']>
  ) => ReviewRequests.use(service => service.getReviewRequestReadyToBePublished(...args))

  static readonly getReviewRequestToAcknowledge = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToAcknowledge']>
  ) => ReviewRequests.use(service => service.getReviewRequestToAcknowledge(...args))

  static readonly getReviewRequestToCategorize = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToCategorize']>
  ) => ReviewRequests.use(service => service.getReviewRequestToCategorize(...args))

  static readonly getReviewRequestToShareOnTheCommunitySlack = (
    ...args: Parameters<(typeof ReviewRequests.Service)['getReviewRequestToShareOnTheCommunitySlack']>
  ) => ReviewRequests.use(service => service.getReviewRequestToShareOnTheCommunitySlack(...args))

  static readonly hasReviewRequestBeenPublished = (
    ...args: Parameters<(typeof ReviewRequests.Service)['hasReviewRequestBeenPublished']>
  ) => ReviewRequests.use(service => service.hasReviewRequestBeenPublished(...args))

  static readonly receiveReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['receiveReviewRequest']>
  ) => ReviewRequests.use(service => service.receiveReviewRequest(...args))

  static readonly recognizeReviewRequestSubject = (
    ...args: Parameters<(typeof ReviewRequests.Service)['recognizeReviewRequestSubject']>
  ) => ReviewRequests.use(service => service.recognizeReviewRequestSubject(...args))

  static readonly listAllPublishedReviewRequestsForStats = ReviewRequests.use(
    service => service.listAllPublishedReviewRequestsForStats,
  )

  static readonly listForPrereviewer = (...args: Parameters<(typeof ReviewRequests.Service)['listForPrereviewer']>) =>
    ReviewRequests.use(service => service.listForPrereviewer(...args))

  static readonly listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications = (
    ...args: Parameters<
      (typeof ReviewRequests.Service)['listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications']
    >
  ) =>
    ReviewRequests.use(service =>
      service.listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications(...args),
    )

  static readonly publishReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['publishReviewRequest']>
  ) => ReviewRequests.use(service => service.publishReviewRequest(...args))

  static readonly recordEmailSentToAcknowledgeReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['recordEmailSentToAcknowledgeReviewRequest']>
  ) => ReviewRequests.use(service => service.recordEmailSentToAcknowledgeReviewRequest(...args))

  static readonly recordFailureToCategorizeReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['recordFailureToCategorizeReviewRequest']>
  ) => ReviewRequests.use(service => service.recordFailureToCategorizeReviewRequest(...args))

  static readonly recordReviewRequestSharedOnTheCommunitySlack = (
    ...args: Parameters<(typeof ReviewRequests.Service)['recordReviewRequestSharedOnTheCommunitySlack']>
  ) => ReviewRequests.use(service => service.recordReviewRequestSharedOnTheCommunitySlack(...args))

  static readonly rejectReviewRequest = (...args: Parameters<(typeof ReviewRequests.Service)['rejectReviewRequest']>) =>
    ReviewRequests.use(service => service.rejectReviewRequest(...args))

  static readonly search = (...args: Parameters<(typeof ReviewRequests.Service)['search']>) =>
    ReviewRequests.use(service => service.search(...args))

  static readonly startReviewRequest = (...args: Parameters<(typeof ReviewRequests.Service)['startReviewRequest']>) =>
    ReviewRequests.use(service => service.startReviewRequest(...args))

  static readonly withdrawReviewRequest = (
    ...args: Parameters<(typeof ReviewRequests.Service)['withdrawReviewRequest']>
  ) => ReviewRequests.use(service => service.withdrawReviewRequest(...args))
}

export const layer = pipe(
  Layer.effect(
    ReviewRequests,
    Effect.gen(function* () {
      return {
        acceptReviewRequest: yield* AcceptReviewRequest,
        categorizeReviewRequest: yield* CategorizeReviewRequest,
        choosePersona: yield* ChoosePersona,
        doesADatasetHaveAReviewRequest: yield* DoesADatasetHaveAReviewRequest,
        doesAPreprintHaveAReviewRequest: yield* DoesAPreprintHaveAReviewRequest,
        doesAReviewRequestNeedADecisionOnReviewNotifications:
          yield* DoesAReviewRequestNeedADecisionOnReviewNotifications,
        findReviewRequestByAPrereviewer: yield* FindReviewRequestByAPrereviewer,
        findReviewRequestsNeedingCategorization: yield* FindReviewRequestsNeedingCategorization,
        getReviewRequestReadyToBePublished: yield* GetReviewRequestReadyToBePublished,
        getReviewRequestToAcknowledge: yield* GetReviewRequestToAcknowledge,
        getReviewRequestToCategorize: yield* GetReviewRequestToCategorize,
        getReviewRequestToShareOnTheCommunitySlack: yield* GetReviewRequestToShareOnTheCommunitySlack,
        getContactAddressForAReviewRequest: yield* GetContactAddressForAReviewRequest,
        getFiveMostRecent: yield* GetFiveMostRecent,
        getNextExpectedCommandForAUserOnAReviewRequest: yield* GetNextExpectedCommandForAUserOnAReviewRequest,
        getPersonaChoice: yield* GetPersonaChoice,
        getReceivedReviewRequest: yield* GetReceivedReviewRequest,
        hasReviewRequestBeenPublished: yield* HasReviewRequestBeenPublished,
        listAllPublishedReviewRequestsForStats: yield* ListAllPublishedReviewRequestsForStats,
        listForPrereviewer: yield* ListForPrereviewer,
        listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications:
          yield* ListPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications,
        receiveReviewRequest: yield* ReceiveReviewRequest,
        recognizeReviewRequestSubject: yield* RecognizeReviewRequestSubject,
        publishReviewRequest: yield* PublishReviewRequest,
        recordEmailSentToAcknowledgeReviewRequest: yield* RecordEmailSentToAcknowledgeReviewRequest,
        recordFailureToCategorizeReviewRequest: yield* RecordFailureToCategorizeReviewRequest,
        recordReviewRequestSharedOnTheCommunitySlack: yield* RecordReviewRequestSharedOnTheCommunitySlack,
        rejectReviewRequest: yield* RejectReviewRequest,
        startReviewRequest: yield* StartReviewRequest,
        withdrawReviewRequest: yield* WithdrawReviewRequest,
        search: yield* Search,
      }
    }),
  ),
)
