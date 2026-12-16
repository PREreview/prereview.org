import { Effect, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { RedirectResponse, type Response } from '../../Response/index.ts'
import { renderDatasetReviewDeclinePage, type ViewModel } from './DatasetReviewDeclinePage.ts'
import { renderInviteDeclinedPage } from './InviteDeclinedPage.ts'
import { renderPreprintReviewDeclinePage } from './PreprintReviewDeclinePage.ts'

export const DeclinePage: (input: {
  invitationId: Uuid.Uuid
}) => Effect.Effect<Response, never, AuthorInvites | Locale> = Effect.fn('AuthorInviteFlow.DeclinePage')(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const locale = yield* Locale

    const [hasBeenDeclined, hasBeenAccepted] = yield* Effect.all(
      [
        authorInvites.hasInvitationBeenDeclined(invitationId),
        authorInvites.hasInvitationBeenAcceptedByAnyone(invitationId),
      ],
      { concurrency: 'unbounded' },
    )

    if (hasBeenDeclined) {
      return renderInviteDeclinedPage({ invitationId, locale })
    }

    if (hasBeenAccepted) {
      return yield* PageNotFound
    }

    const review = yield* authorInvites.getReviewForInvitation(invitationId)

    return Match.valueTags(review, {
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

        return renderDatasetReviewDeclinePage({ locale, viewModel })
      },
      PublishedPreprintReview: review => renderPreprintReviewDeclinePage({ locale, invitationId, review }),
    })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    ReviewIsNotFound: () => PageNotFound,
    ReviewIsUnavailable: () => HavingProblemsPage,
    UnableToQuery: () => HavingProblemsPage,
  }),
)

export const DeclineSubmission: (input: {
  invitationId: Uuid.Uuid
}) => Effect.Effect<Response, never, AuthorInvites | Locale> = Effect.fn('AuthorInviteFlow.DeclineSubmission')(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const declinedAt = yield* Temporal.currentInstant

    const reviewId = yield* authorInvites.getReviewIdForInvitation(invitationId)

    yield* authorInvites.declineInvite({ invitationId, reviewId, declinedAt })

    return RedirectResponse({ location: Routes.AuthorInviteDecline.href({ invitationId }) })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    InvitationHasBeenAccepted: () => PageNotFound,
    UnableToHandleCommand: () => HavingProblemsPage,
    UnableToQuery: () => HavingProblemsPage,
  }),
)
