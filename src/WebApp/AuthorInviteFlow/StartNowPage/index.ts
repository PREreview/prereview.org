import { Effect, Match, Option } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderPreprintReviewStartNowPage } from './PreprintReviewStartNowPage.ts'
import { renderStartNowPage, type ViewModel } from './StartNowPage.ts'

export const StartNowPage: (input: { invitationId: Uuid }) => Effect.Effect<Response, never, AuthorInvites | Locale> =
  Effect.fn('AuthorInviteFlow.StartNowPage')(
    function* ({ invitationId }) {
      const authorInvites = yield* AuthorInvites
      const locale = yield* Locale
      const user = yield* Effect.serviceOption(LoggedInUser)

      const hasBeenDeclined = yield* authorInvites.hasInvitationBeenDeclined(invitationId)

      if (hasBeenDeclined) {
        return RedirectResponse({ location: Routes.AuthorInviteDecline.href({ invitationId }) })
      }

      const review = yield* authorInvites.getReviewForInvitation(invitationId)

      return yield* Match.valueTags(review, {
        PublishedDatasetReview: review => {
          const viewModel = {
            ...review,
            invitationId,
            dataset: {
              id: review.dataset.id,
              title: review.dataset.title.text,
              language: review.dataset.title.language,
              url: review.dataset.url,
            },
          } satisfies ViewModel

          return Effect.succeed(renderStartNowPage({ locale, isLoggedIn: Option.isSome(user), viewModel }))
        },
        PublishedPreprintReview: review =>
          Effect.succeed(
            renderPreprintReviewStartNowPage({ locale, isLoggedIn: Option.isSome(user), invitationId, review }),
          ),
      })
    },
    Effect.catchTags({
      InvitationNotFound: () => PageNotFound,
      ReviewIsNotFound: () => PageNotFound,
      ReviewIsUnavailable: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
    }),
  )
