import { Array, Effect } from 'effect'
import { Locale } from '../../Context.ts'
import * as PreprintReviews from '../../Domain/PreprintReviews/index.ts'
import { getPreprint, type IndeterminatePreprintId } from '../../Domain/Preprints/index.ts'
import { PageNotFound } from '../PageNotFound/index.ts'
import { createFailureMessage } from './FailureMessage.ts'
import { createPreprintReviewsPage } from './PreprintReviewsPage.ts'

export const PreprintReviewsPage = Effect.fn('PreprintReviewsPage')(
  function* ({ id }: { id: IndeterminatePreprintId }) {
    const locale = yield* Locale

    const preprint = yield* getPreprint(id)

    const { rapidPrereviews, reviews } = yield* Effect.all(
      {
        rapidPrereviews: Effect.orElseSucceed(PreprintReviews.getRapidPrereviewsForAPreprint(preprint.id), Array.empty),
        reviews: PreprintReviews.getForPreprint(preprint.id),
      },
      { concurrency: 'unbounded' },
    )

    return createPreprintReviewsPage({ locale, preprint, rapidPrereviews, reviews })
  },
  Effect.catchTags({
    PreprintIsNotFound: () => PageNotFound,
    PreprintIsUnavailable: () => Locale.useSync(createFailureMessage),
    PrereviewsAreUnavailable: () => Locale.useSync(createFailureMessage),
  }),
)
