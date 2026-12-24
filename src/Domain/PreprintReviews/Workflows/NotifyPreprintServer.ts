import { Effect, Match, Option, pipe } from 'effect'
import { CoarNotify } from '../../../ExternalApis/index.ts'
import * as FeatureFlags from '../../../FeatureFlags.ts'
import * as PublicUrl from '../../../public-url.ts'
import * as Routes from '../../../routes.ts'
import { Doi, Handle, Uuid } from '../../../types/index.ts'
import * as Preprints from '../../Preprints/index.ts'
import * as Errors from '../Errors.ts'
import { PreprintReviews } from '../PreprintReviews.ts'

export const NotifyPreprintServer = Effect.fn('PreprintReviews.notifyPreprintServer')(
  function* (reviewId: Uuid.Uuid | number) {
    const sendCoarNotifyMessages = yield* FeatureFlags.sendCoarNotifyMessages

    if (sendCoarNotifyMessages === false) {
      return
    }

    const prereview = yield* PreprintReviews.getPublishedPreprintReview(reviewId)

    const preprint = prereview.preprint

    if (preprint._tag !== 'AvailablePreprint') {
      return
    }

    const target = pipe(
      Match.value(sendCoarNotifyMessages),
      Match.withReturnType<Option.Option<Preprints.CoarNotifyTarget>>(),
      Match.when('sandbox', () =>
        Option.some({
          target: {
            id: new URL('https://coar-notify-inbox.fly.dev'),
            inbox: new URL('https://coar-notify-inbox.fly.dev/inbox'),
            type: 'Service',
          },
          contentType: 'application/ld+json',
        }),
      ),
      Match.when(true, () => Preprints.getCoarNotifyTarget(preprint.id)),
      Match.exhaustive,
    )

    if (Option.isNone(target)) {
      return
    }

    const context: CoarNotify.AnnounceReview['context'] = pipe(
      Match.value(preprint.id),
      Match.tag('KtisisPreprintId', id => ({
        id: Handle.toUrl(id.value),
        'ietf:cite-as': Handle.toUrl(id.value),
      })),
      Match.tag('PhilsciPreprintId', id => ({
        id: new URL(`https://philsci-archive.pitt.edu/${id.value}/`),
        'ietf:cite-as': new URL(`https://philsci-archive.pitt.edu/${id.value}/`),
      })),
      Match.orElse(id => ({
        id: Doi.toUrl(id.value),
        'ietf:cite-as': id.value,
      })),
    )

    yield* CoarNotify.sendMessage(
      {
        id: new URL(`urn:uuid:${yield* Uuid.v4()}`),
        '@context': ['https://www.w3.org/ns/activitystreams', 'https://coar-notify.net'],
        type: ['Announce', 'coar-notify:ReviewAction'],
        origin: {
          id: yield* PublicUrl.forRoute(Routes.HomePage),
          inbox: yield* PublicUrl.forRoute(Routes.Inbox),
          type: 'Service',
        },
        target: target.value.target,
        context,
        object: {
          id: yield* PublicUrl.forRoute(Routes.Review, { id: prereview.id }),
          'ietf:cite-as': prereview.doi,
          type: ['Page', 'sorg:Review'],
        },
      },
      { contentType: target.value.contentType },
    )
  },
  Effect.tapError(error =>
    Effect.logError('Failed to notify a preprint server of a review').pipe(Effect.annotateLogs({ error })),
  ),
  Effect.catch(error => new Errors.FailedToNotifyPreprintServer({ cause: error })),
)
