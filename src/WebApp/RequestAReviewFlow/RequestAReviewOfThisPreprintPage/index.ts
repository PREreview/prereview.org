import { Effect, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import type * as Response from '../../Response/index.ts'
import { RequestAReviewOfThisPreprintPage as MakeResponse } from './RequestAReviewOfThisPreprintPage.ts'
import { WithdrawnPreprintPage } from './WithdrawnPreprintPage.ts'

export const RequestAReviewOfThisPreprintPage: ({
  preprintId,
}: {
  preprintId: Preprints.IndeterminatePreprintId
}) => Effect.Effect<Response.Response, never, Preprints.Preprints | Locale> = Effect.fn(
  'RequestAReviewFlow.RequestAReviewOfThisPreprintPage',
)(
  function* ({ preprintId }) {
    const user = yield* Effect.serviceOption(LoggedInUser)
    const locale = yield* Locale

    const preprint = yield* Preprints.getPreprintTitle(preprintId)

    if (preprint._tag === 'WithdrawnPreprintTitle') {
      return WithdrawnPreprintPage({ preprint: preprint.id, locale })
    }

    return MakeResponse({ preprint, isLoggedIn: Option.isSome(user), locale })
  },
  Effect.catchTags({
    PreprintIsNotFound: () => PageNotFound,
    PreprintIsUnavailable: () => HavingProblemsPage,
  }),
)
