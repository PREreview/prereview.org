import { Boolean, Effect, Match, pipe, Predicate } from 'effect'
import { format } from 'fp-ts-routing'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import { Prereviewers } from '../../Domain/Prereviewers/index.ts'
import type { SupportedLocale } from '../../locales/index.ts'
import { EffectToFpts } from '../../RefactoringUtilities/index.ts'
import { connectOrcidMatch, connectOrcidStartMatch } from '../../routes.ts'
import type { User } from '../../user.ts'
import { havingProblemsPage } from '../http-error.ts'
import { LogInResponse, RedirectResponse } from '../Response/index.ts'
import { connectOrcidPage } from './connect-orcid-page.ts'

export const connectOrcid = ({ locale, user }: { locale: SupportedLocale; user?: User }) =>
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
    RTE.matchW(
      error =>
        Match.value(error).pipe(
          Match.literals({
            'no-session': () => LogInResponse({ location: format(connectOrcidMatch.formatter, {}) }),
          }),
          Match.tagsExhaustive({
            UnableToQuery: () => havingProblemsPage(locale),
          }),
        ),
      ({ orcidConnection }) =>
        Boolean.match(orcidConnection, {
          onTrue: () => RedirectResponse({ location: format(connectOrcidStartMatch.formatter, {}) }),
          onFalse: () => connectOrcidPage(locale),
        }),
    ),
  )
