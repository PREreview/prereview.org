import type * as ReviewRequests from '../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../routes.ts'
import type { Uuid } from '../../types/Uuid.ts'

export const RouteForCommand = (command: ReviewRequests.NextExpectedCommand): Routes.Route<{ reviewRequestId: Uuid }> =>
  commandRoutes[command]

const commandRoutes = {
  ChoosePersona: Routes.RequestAReviewChooseYourPersona,
  PublishReviewRequest: Routes.RequestAReviewCheckYourRequest,
} satisfies Record<ReviewRequests.NextExpectedCommand, Routes.Route<{ reviewRequestId: Uuid }>>
