import { Effect, pipe } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import * as Routes from '../../../routes.ts'
import { Temporal } from '../../../types/index.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { LoggedInUser } from '../../../user.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { NoPermissionPage } from '../../NoPermissionPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import { type Response, RedirectResponse } from '../../Response/index.ts'
import { RouteForCommand } from '../RouteForCommand.ts'
import { renderCarryOnPage } from './CarryOnPage.ts'

export const AcceptInvite: (input: {
  invitationId: Uuid
}) => Effect.Effect<Response, never, AuthorInvites | LoggedInUser | Locale> = Effect.fn(
  'AuthorInviteFlow.AcceptInvite',
)(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const user = yield* LoggedInUser
    const locale = yield* Locale

    const [hasAlreadyBeenAccepted, reviewId] = yield* Effect.all(
      [
        pipe(
          authorInvites.hasInvitationBeenAccepted({ invitationId, orcidId: user.orcid }),
          Effect.tap(hasAlreadyBeenAccepted =>
            hasAlreadyBeenAccepted
              ? Effect.void
              : Effect.flatMap(Temporal.currentInstant, acceptedAt =>
                  authorInvites.acceptInvite({ invitationId, orcidId: user.orcid, acceptedAt }),
                ),
          ),
        ),
        authorInvites.getReviewIdForInvitation(invitationId),
      ],
      { concurrency: 'unbounded' },
    )

    const nextExpectedCommand = yield* authorInvites.getNextExpectedCommandForAPrereviewerOnAReview({
      reviewId,
      orcidId: user.orcid,
    })

    const nextStep = RouteForCommand(nextExpectedCommand).href({ reviewId })

    if (hasAlreadyBeenAccepted) {
      return renderCarryOnPage({ invitationId, nextStep, locale })
    }

    return RedirectResponse({ location: nextStep })
  },
  (effect, { invitationId }) =>
    Effect.catchTags(effect, {
      InvitationNotFound: () => PageNotFound,
      InvitationHasAlreadyBeenAcceptedByAnotherPrereviewer: () => NoPermissionPage,
      InvitationHasBeenDeclined: () =>
        Effect.succeed(RedirectResponse({ location: Routes.AuthorInviteDecline.href({ invitationId }) })),
      NothingToDo: Effect.fnUntraced(
        function* () {
          const authorInvites = yield* AuthorInvites

          const reviewId = yield* authorInvites.getReviewIdForInvitation(invitationId)

          return RedirectResponse({ location: Routes.AuthorInvitePublished.href({ reviewId }) })
        },
        Effect.catch(() => HavingProblemsPage),
      ),
      PrereviewerIsNotListedOnTheReview: () => HavingProblemsPage,
      UnableToHandleCommand: () => HavingProblemsPage,
      UnableToQuery: () => HavingProblemsPage,
    }),
)
