import { Effect, Match, Predicate, pipe } from 'effect'
import { format } from 'fp-ts-routing'
import * as RT from 'fp-ts/lib/ReaderTask.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { P, match } from 'ts-pattern'
import { Prereviewers } from '../../Domain/Prereviewers/index.ts'
import type { SupportedLocale } from '../../locales/index.ts'
import { type DeleteOrcidTokenEnv, deleteOrcidToken } from '../../orcid-token.ts'
import { EffectToFpts } from '../../RefactoringUtilities/index.ts'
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
    RTE.bindW(
      'orcidConnection',
      EffectToFpts.toReaderTaskEitherK(({ user }) =>
        pipe(
          Prereviewers.getOrcidRecordConnection(user.orcid),
          Effect.map(Predicate.isTagged('Connected')),
          Effect.catchTag('OrcidRecordHasNeverBeenConnected', () => Effect.succeed(false)),
        ),
      ),
    ),
    RTE.let('method', () => method),
    RTE.let('locale', () => locale),
    RTE.matchEW(
      error =>
        RT.of(
          Match.value(error).pipe(
            Match.literals({
              'no-session': () => LogInResponse({ location: format(disconnectOrcidMatch.formatter, {}) }),
            }),
            Match.tagsExhaustive({
              UnableToQuery: () => havingProblemsPage(locale),
            }),
          ),
        ),
      state =>
        match(state)
          .returnType<RT.ReaderTask<DeleteOrcidTokenEnv, FlashMessageResponse | RedirectResponse | PageResponse>>()
          .with({ orcidConnection: false }, () =>
            RT.of(RedirectResponse({ location: format(myDetailsMatch.formatter, {}) })),
          )
          .with({ orcidConnection: true, method: 'POST' }, handleForm)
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
