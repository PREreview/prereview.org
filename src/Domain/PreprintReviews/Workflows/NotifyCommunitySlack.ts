import { Array, Effect } from 'effect'
import { CommunitySlack } from '../../../ExternalInteractions/index.ts'
import * as PublicUrl from '../../../public-url.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { matchPersona } from '../../Prereviewers/index.ts'
import * as Errors from '../Errors.ts'
import { PreprintReviews } from '../PreprintReviews.ts'

export const NotifyCommunitySlack = Effect.fn('PreprintReviews.notifyCommunitySlack')(
  function* (reviewId: Uuid | number) {
    const prereview = yield* PreprintReviews.getPublishedPreprintReview(reviewId)

    const author = matchPersona(Array.headNonEmpty(prereview.authors.named), {
      onPublic: persona => persona.displayName,
      onPseudonym: persona => persona.pseudonym,
    })
    const url = yield* PublicUrl.forRoute(Routes.Review, { id: prereview.id })

    yield* CommunitySlack.sharePreprintReview({ author, url })
  },
  Effect.tapError(error =>
    Effect.logError('Failed to notify the Community Slack of a preprint review').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new Errors.FailedToNotifyCommunitySlack({ cause: error })),
)
