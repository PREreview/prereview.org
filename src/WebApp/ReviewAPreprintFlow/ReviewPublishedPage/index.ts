import { Array, Data, Effect, Equal, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { type PublishedPreprintReview, PreprintReviews } from '../../../Domain/PreprintReviews/index.ts'
import * as PublicUrl from '../../../public-url.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import type * as Response from '../../Response/index.ts'
import { ReviewPublishedPage as MakeResponse } from './ReviewPublishedPage.ts'

class PreprintTitleIsUnavailable extends Data.TaggedError('PreprintTitleIsUnavailable') {}

export const ReviewPublishedPage: (input: {
  preprintReviewId: Uuid.Uuid
}) => Effect.Effect<Response.Response, never, PreprintReviews | Locale | LoggedInUser | PublicUrl.PublicUrl> =
  Effect.fn('ReviewAPreprintFlow.ReviewPublishedPage')(
    function* ({ preprintReviewId }) {
      const user = yield* LoggedInUser
      const { authorId, status } = yield* PreprintReviews.getPublicationStatusOfAPreprintReview(preprintReviewId)

      if (!Equal.equals(user.orcid, authorId)) {
        return yield* PageNotFound
      }

      return yield* Match.value(status).pipe(
        Match.literalsExhaustive({
          NotRequested: () => PageNotFound,
          BeingPublished: () => PageNotFound,
          Published: () => showPublishedReview(preprintReviewId),
        }),
      )
    },
    Effect.catchTags({
      PreprintTitleIsUnavailable: () => HavingProblemsPage,
      PrereviewIsNotFound: () => PageNotFound,
      PrereviewIsUnavailable: () => HavingProblemsPage,
      PrereviewWasRemoved: () => PageNotFound,
      UnableToQuery: () => HavingProblemsPage,
      UnknownPreprintReview: () => PageNotFound,
    }),
  )

const showPublishedReview = Effect.fnUntraced(function* (preprintReviewId: Uuid.Uuid) {
  const locale = yield* Locale
  const review = yield* PreprintReviews.getPublishedPreprintReview(preprintReviewId)
  const preprint = yield* toPreprint(review.preprint)
  const url = yield* PublicUrl.forRoute(Routes.Review, { id: preprintReviewId })

  return MakeResponse({
    doi: review.doi,
    persona: Array.headNonEmpty(review.authors.named)._tag === 'PublicPersona' ? 'public' : 'pseudonym',
    hasOtherAuthors: review.authors.named.length > 1 || review.authors.anonymous > 0,
    preprint,
    url,
    locale,
  })
})

const toPreprint = Match.typeTags<PublishedPreprintReview['preprint']>()({
  AvailablePreprint: ({ id, title }) => Effect.succeed({ id, title }),
  WithdrawnPreprint: ({ id, title }) =>
    title === undefined ? Effect.fail(new PreprintTitleIsUnavailable()) : Effect.succeed({ id, title: title.text }),
  NoLongerAvailablePreprint: () => Effect.fail(new PreprintTitleIsUnavailable()),
})
