import { Effect, Equal, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { PreprintReviews } from '../../../Domain/PreprintReviews/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import * as Response from '../../Response/index.ts'
import { ReviewBeingPublishedPage as MakeResponse } from './ReviewBeingPublishedPage.ts'

export const ReviewBeingPublishedPage: (input: {
  preprintReviewId: Uuid.Uuid
}) => Effect.Effect<Response.Response, never, PreprintReviews | Locale | LoggedInUser> = Effect.fn(
  'ReviewAPreprintFlow.ReviewBeingPublishedPage',
)(
  function* ({ preprintReviewId }) {
    const user = yield* LoggedInUser
    const locale = yield* Locale
    const { authorId, status } = yield* PreprintReviews.getPublicationStatusOfAPreprintReview(preprintReviewId)

    if (!Equal.equals(user.orcid, authorId)) {
      return yield* PageNotFound
    }

    return yield* Match.value(status).pipe(
      Match.literalsExhaustive({
        NotRequested: () => PageNotFound,
        BeingPublished: () => Effect.succeed(MakeResponse({ preprintReviewId, locale })),
        Published: () =>
          Effect.succeed(
            Response.RedirectResponse({ location: Routes.ReviewAPreprintReviewPublished.href({ preprintReviewId }) }),
          ),
      }),
    )
  },
  Effect.catchTags({
    UnableToQuery: () => HavingProblemsPage,
    UnknownPreprintReview: () => PageNotFound,
  }),
)
