import { Array, Boolean, Effect, Match, Option, pipe, UndefinedOr } from 'effect'
import { Email } from '../../../ExternalInteractions/index.ts'
import { Temporal, type Uuid } from '../../../types/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Prereviewers from '../../Prereviewers/index.ts'
import { ReviewRequests } from '../../ReviewRequests/index.ts'
import * as Errors from '../Errors.ts'
import * as PreprintReviews from '../PreprintReviews.ts'

export const NotifyReviewRequestersOfReview = Effect.fn('PreprintReviews.notifyReviewRequestersOfReview')(
  function* (reviewId: Uuid.Uuid | number) {
    const prereview = yield* PreprintReviews.PreprintReviews.getPublishedPreprintReview(reviewId)

    const preprint = Match.valueTags(prereview.preprint, {
      AvailablePreprint: preprint =>
        Option.some(Preprints.PreprintTitle({ id: preprint.id, language: preprint.language, title: preprint.title })),
      NoLongerAvailablePreprint: () => Option.none(),
      WithdrawnPreprint: preprint =>
        UndefinedOr.match(preprint.title, {
          onUndefined: () => Option.none(),
          onDefined: title =>
            Option.some(Preprints.PreprintTitle({ id: preprint.id, language: title.language, title: title.text })),
        }),
    })

    if (Option.isNone(preprint)) {
      return
    }

    const requestersNeedingNotification = yield* pipe(
      ReviewRequests.listPrereviewersWhoRequestedReviewsOfAPreprintAndHaveOptedInToNotifications(preprint.value.id),
      Effect.andThen(
        Effect.filter(
          requester =>
            Effect.map(
              PreprintReviews.hasAPrereviewerBeenNotifiedOfAReview({ prereviewId: prereview.id, orcidId: requester }),
              Boolean.not,
            ),
          { concurrency: 'unbounded' },
        ),
      ),
    )

    yield* Effect.forEach(
      requestersNeedingNotification,
      Effect.fnUntraced(function* (orcidId) {
        const requester = yield* Prereviewers.getContactDetails(orcidId)

        yield* Email.notifyRequesterOfReview({
          requester: {
            name: requester.name,
            emailAddress: requester.email,
          },
          review: {
            author: Option.some(
              Prereviewers.matchPersona(Array.headNonEmpty(prereview.authors.named), {
                onPublic: persona => persona.displayName,
                onPseudonym: persona => persona.pseudonym,
              }),
            ),
            id: prereview.id,
            preprint: preprint.value,
          },
        })

        yield* PreprintReviews.recordEmailSentToNotifyPrereviewerOfAPrereview({
          orcidId,
          prereviewId: prereview.id,
          sentAt: yield* Temporal.currentInstant,
        })
      }, Effect.uninterruptible),
      { concurrency: 'unbounded', discard: true },
    )
  },
  Effect.tapError(error =>
    Effect.logError('Failed to notify review requesters of a review').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new Errors.FailedToNotifyReviewRequesters({ cause: error })),
)
