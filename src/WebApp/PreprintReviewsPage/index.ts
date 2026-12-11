import { Array, Effect, Option, pipe } from 'effect'
import { Locale } from '../../Context.ts'
import * as PreprintReviews from '../../Domain/PreprintReviews/index.ts'
import { getPreprint, type IndeterminatePreprintId, requireNotWithdrawn } from '../../Domain/Preprints/index.ts'
import { PageNotFound } from '../PageNotFound/index.ts'
import { createFailureMessage } from './FailureMessage.ts'
import {
  createPreprintReviewsPage,
  createPreprintReviewsPageForAPreprintThatIsNoLongerAvailable,
} from './PreprintReviewsPage.ts'

export const PreprintReviewsPage = Effect.fn('PreprintReviewsPage')(
  function* ({ id }: { id: IndeterminatePreprintId }) {
    const locale = yield* Locale

    const preprint = yield* pipe(
      getPreprint(id),
      Effect.flatMap(requireNotWithdrawn),
      Effect.map(Option.some),
      Effect.catchTag('PreprintIsNotFound', () => Effect.succeedNone),
    )

    if (Option.isSome(preprint)) {
      const { rapidPrereviews, reviews } = yield* getReviews(preprint.value.id)

      return createPreprintReviewsPage({ locale, preprint: preprint.value, rapidPrereviews, reviews })
    }

    const { rapidPrereviews, reviews } = yield* getReviews(id)

    if (Array.isReadonlyArrayEmpty(reviews) && Array.isReadonlyArrayEmpty(rapidPrereviews)) {
      return yield* PageNotFound
    }

    return createPreprintReviewsPageForAPreprintThatIsNoLongerAvailable({ id, locale, rapidPrereviews, reviews })
  },
  Effect.catchTags({
    PreprintIsUnavailable: () => Locale.useSync(createFailureMessage),
    PrereviewsAreUnavailable: () => Locale.useSync(createFailureMessage),
  }),
)

const getReviews = (id: IndeterminatePreprintId) =>
  Effect.all(
    {
      rapidPrereviews: Effect.orElseSucceed(PreprintReviews.getRapidPrereviewsForAPreprint(id), Array.empty),
      reviews: PreprintReviews.getForPreprint(id),
    },
    { concurrency: 'unbounded' },
  )
