import { Effect, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import type * as Response from '../../Response/index.ts'
import { RequestAReviewOfThisDatasetPage as MakeResponse } from './RequestAReviewOfThisDatasetPage.ts'

export const RequestAReviewOfThisDatasetPage: ({
  datasetId,
}: {
  datasetId: Datasets.DatasetId
}) => Effect.Effect<Response.Response, never, Datasets.Datasets | Locale> = Effect.fn(
  'RequestAReviewFlow.RequestAReviewOfThisDatasetPage',
)(
  function* ({ datasetId }) {
    const user = yield* Effect.serviceOption(LoggedInUser)
    const locale = yield* Locale

    const dataset = yield* Datasets.getDatasetTitle(datasetId)

    return MakeResponse({ dataset, isLoggedIn: Option.isSome(user), locale })
  },
  Effect.catchTags({
    DatasetIsNotFound: () => PageNotFound,
    DatasetIsUnavailable: () => HavingProblemsPage,
  }),
)
