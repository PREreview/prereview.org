import { Boolean, Duration, Effect, Equal, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { PreprintReviews } from '../../../Domain/PreprintReviews/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import * as Response from '../../Response/index.ts'
import {
  ReviewBeingPublishedPage as MakeResponse,
  ReviewBeingPublishedPartial,
  ReviewPublishedPartial,
  type WaitTime,
} from './ReviewBeingPublishedPage.ts'

export const ReviewBeingPublishedPage: (input: {
  preprintReviewId: Uuid.Uuid
  partial?: boolean
}) => Effect.Effect<Response.Response, never, PreprintReviews | Locale | LoggedInUser> = Effect.fn(
  'ReviewAPreprintFlow.ReviewBeingPublishedPage',
)(
  function* ({ preprintReviewId, partial = false }) {
    const user = yield* LoggedInUser
    const locale = yield* Locale
    const { authorId, status } = yield* PreprintReviews.getPublicationStatusOfAPreprintReview(preprintReviewId)

    if (!Equal.equals(user.orcid, authorId)) {
      return yield* PageNotFound
    }

    return yield* Match.valueTags(status, {
      NotRequested: () => PageNotFound,
      BeingPublished: ({ requestedAt }) =>
        Effect.map(Temporal.currentInstant, now => {
          const waitTime = toWaitTime(requestedAt, now)

          return Boolean.match(partial, {
            onTrue: () => ReviewBeingPublishedPartial({ preprintReviewId, waitTime, locale }),
            onFalse: () => MakeResponse({ preprintReviewId, waitTime, locale }),
          })
        }),
      Published: () =>
        Effect.succeed(
          Boolean.match(partial, {
            onTrue: () => ReviewPublishedPartial({ preprintReviewId, locale }),
            onFalse: () =>
              Response.RedirectResponse({ location: Routes.ReviewAPreprintReviewPublished.href({ preprintReviewId }) }),
          }),
        ),
    })
  },
  Effect.catchTags({
    UnableToQuery: () => HavingProblemsPage,
    UnknownPreprintReview: () => PageNotFound,
  }),
)

const toWaitTime = (requestedAt: Temporal.Instant, now: Temporal.Instant): WaitTime =>
  Duration.isLessThan(Duration.millis(now.epochMilliseconds - requestedAt.epochMilliseconds), Duration.seconds(30))
    ? 'Short'
    : 'Long'
