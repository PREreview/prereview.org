import { Array, Effect, Match, Option, pipe } from 'effect'
import { Locale } from '../../Context.ts'
import * as PreprintReviews from '../../Domain/PreprintReviews/index.ts'
import { getPreprint, type IndeterminatePreprintId } from '../../Domain/Preprints/index.ts'
import { PageNotFound } from '../PageNotFound/index.ts'
import { createFailureMessage } from './FailureMessage.ts'
import {
  createPreprintReviewsPage,
  createPreprintReviewsPageForAPreprintThatIsNoLongerAvailable,
  createPreprintReviewsPageForAWithdrawnPreprint,
} from './PreprintReviewsPage.ts'

export const PreprintReviewsPage = Effect.fn('PreprintReviewsPage')(
  function* ({ id }: { id: IndeterminatePreprintId }) {
    const locale = yield* Locale

    const preprint = yield* pipe(
      getPreprint(id),
      Effect.map(Option.some),
      Effect.catchTag('PreprintIsNotFound', () => Effect.succeedNone),
    )

    if (Option.isSome(preprint)) {
      const { rapidPrereviews, reviews } = yield* getReviews(preprint.value.id)

      return Match.valueTags(preprint.value, {
        Preprint: preprint => createPreprintReviewsPage({ locale, preprint, rapidPrereviews, reviews }),
        WithdrawnPreprint: preprint =>
          createPreprintReviewsPageForAWithdrawnPreprint({ locale, preprint, rapidPrereviews, reviews }),
      })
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
