import type * as Preprints from '../../Domain/Preprints/index.ts'
import type * as ReviewRequests from '../../Domain/ReviewRequests/index.ts'
import * as Routes from '../../routes.ts'
import type { Uuid } from '../../types/Uuid.ts'

export const RouteForCommand = (
  command: ReviewRequests.NextExpectedCommand,
): Pick<Routes.Route<{ preprintId: Preprints.IndeterminatePreprintId; reviewRequestId: Uuid }>, 'href'> =>
  commandRoutes[command]

const commandRoutes = {
  ChoosePersona: Routes.RequestAReviewChooseYourPersona,
  PublishReviewRequest: Routes.RequestAReviewCheckYourRequest,
} satisfies Record<
  ReviewRequests.NextExpectedCommand,
  Pick<Routes.Route<{ preprintId: Preprints.IndeterminatePreprintId; reviewRequestId: Uuid }>, 'href'>
>
