import { Effect, Match } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import type { Uuid } from '../../../types/index.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import type { Response } from '../../Response/index.ts'
import { renderDatasetReviewDeclinePage, type ViewModel } from './DatasetReviewDeclinePage.ts'
import { renderInviteDeclinedPage } from './InviteDeclinedPage.ts'
import { renderPreprintReviewDeclinePage } from './PreprintReviewDeclinePage.ts'

export const DeclinePage: (input: {
  invitationId: Uuid.Uuid
}) => Effect.Effect<Response, never, AuthorInvites | Locale> = Effect.fn('AuthorInviteFlow.DeclinePage')(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const locale = yield* Locale

    const hasBeenDeclined = yield* authorInvites.hasInvitationBeenDeclined(invitationId)

    if (hasBeenDeclined) {
      return renderInviteDeclinedPage({ invitationId, locale })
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
