import { Match, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { P, match } from 'ts-pattern'
import type { SupportedLocale } from '../../locales/index.ts'
import { type DeleteOrcidTokenEnv, deleteOrcidToken, maybeGetOrcidToken } from '../../orcid-token.ts'
import { disconnectOrcidMatch, myDetailsMatch } from '../../routes.ts'
import type { User } from '../../user.ts'
import { havingProblemsPage } from '../http-error.ts'
import { FlashMessageResponse, LogInResponse, type PageResponse, RedirectResponse } from '../Response/index.ts'
import { disconnectOrcidPage } from './disconnect-orcid-page.ts'
import { disconnectFailureMessage } from './failure-message.ts'

export const disconnectOrcid = ({ method, locale, user }: { method: string; locale: SupportedLocale; user?: User }) =>
  pipe(
    RTE.Do,
    RTE.apS('user', RTE.fromNullable('no-session' as const)(user)),
    RTE.bindW('orcidToken', ({ user }) => maybeGetOrcidToken(user.orcid)),
    RTE.let('method', () => method),
    RTE.let('locale', () => locale),
    RTE.matchEW(
      error =>
        RT.of(
          Match.value(error).pipe(
            Match.literalsExhaustive({
              'no-session': () => LogInResponse({ location: format(disconnectOrcidMatch.formatter, {}) }),
              unavailable: () => havingProblemsPage(locale),
            }),
          ),
        ),
      state =>
        match(state)
          .returnType<RT.ReaderTask<DeleteOrcidTokenEnv, FlashMessageResponse | RedirectResponse | PageResponse>>()
          .with({ orcidToken: undefined }, () =>
            RT.of(RedirectResponse({ location: format(myDetailsMatch.formatter, {}) })),
          )
          .with({ orcidToken: P.not(undefined), method: 'POST' }, handleForm)
          .with({ method: P.string }, () => RT.of(disconnectOrcidPage(locale)))
          .exhaustive(),
    ),
  )

const handleForm = ({ locale, user }: { locale: SupportedLocale; user: User }) =>
  pipe(
    deleteOrcidToken(user.orcid),
    RTE.matchW(
      () => disconnectFailureMessage(locale),
      () => FlashMessageResponse({ location: format(myDetailsMatch.formatter, {}), message: 'orcid-disconnected' }),
    ),
  )
