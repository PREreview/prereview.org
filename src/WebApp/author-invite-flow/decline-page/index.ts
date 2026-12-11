import { Match, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import type * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import type * as TE from 'fp-ts/lib/TaskEither.js'
import { P, match } from 'ts-pattern'
import {
  type GetAuthorInviteEnv,
  type SaveAuthorInviteEnv,
  getAuthorInvite,
  saveAuthorInvite,
} from '../../../author-invite.ts'
import type { PrereviewOfAnAvailablePreprint as Prereview } from '../../../Domain/PreprintReviews/index.ts'
import type { SupportedLocale } from '../../../locales/index.ts'
import { authorInviteDeclineMatch } from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import { havingProblemsPage, pageNotFound } from '../../http-error.ts'
import {
  type LogInResponse,
  type PageResponse,
  RedirectResponse,
  type StreamlinePageResponse,
} from '../../Response/index.ts'
import { declinePage } from './decline-page.ts'
import { inviteDeclinedPage } from './invite-declined-page.ts'

export type { PrereviewOfAnAvailablePreprint as Prereview } from '../../../Domain/PreprintReviews/index.ts'

export interface GetPrereviewEnv {
  getPrereview: (id: number) => TE.TaskEither<'unavailable', Prereview>
}

const getPrereview = (id: number): RTE.ReaderTaskEither<GetPrereviewEnv, 'unavailable' | 'not-found', Prereview> =>
  RTE.asksReaderTaskEither(RTE.fromTaskEitherK(({ getPrereview }) => getPrereview(id)))

export const authorInviteDecline = ({
  id,
  locale,
  method,
}: {
  id: Uuid
  locale: SupportedLocale
  method: string
}): RT.ReaderTask<
  GetAuthorInviteEnv & GetPrereviewEnv & SaveAuthorInviteEnv,
  LogInResponse | PageResponse | RedirectResponse | StreamlinePageResponse
> =>
  Match.value(method).pipe(
    Match.when('POST', () => handleDecline(id, locale)),
    Match.orElse(() => showDeclinePage(id, locale)),
  )

const showDeclinePage = (id: Uuid, locale: SupportedLocale) =>
  pipe(
    RTE.Do,
    RTE.let('locale', () => locale),
    RTE.let('inviteId', () => id),
    RTE.apS(
      'invite',
      pipe(
        getAuthorInvite(id),
        RTE.chainW(invite =>
          match(invite)
            .with({ status: P.union('assigned', 'completed') }, () => RTE.left('not-found' as const))
            .with({ status: 'declined' }, () => RTE.left('declined' as const))
            .with({ status: 'open' }, RTE.right)
            .otherwise(RTE.right),
        ),
      ),
    ),
    RTE.bindW('review', ({ invite }) => getPrereview(invite.review)),
    RTE.matchW(
      error =>
        Match.value(error).pipe(
          Match.literalsExhaustive({
            declined: () => inviteDeclinedPage(locale, id),
            'not-found': () => pageNotFound(locale),
            unavailable: () => havingProblemsPage(locale),
          }),
        ),
      declinePage,
    ),
  )

const handleDecline = (id: Uuid, locale: SupportedLocale) =>
  pipe(
    getAuthorInvite(id),
    RTE.chainFirstW(invite =>
      match(invite)
        .with({ status: P.union('assigned', 'completed') }, () => RTE.left('not-found' as const))
        .with({ status: 'declined' }, () => RTE.right(undefined))
        .with({ status: 'open' }, invite => saveAuthorInvite(id, { status: 'declined', review: invite.review }))
        .exhaustive(),
    ),
    RTE.matchW(
      error =>
        Match.value(error).pipe(
          Match.literalsExhaustive({
            'not-found': () => pageNotFound(locale),
            unavailable: () => havingProblemsPage(locale),
          }),
        ),
      () => RedirectResponse({ location: format(authorInviteDeclineMatch.formatter, { id }) }),
    ),
  )
