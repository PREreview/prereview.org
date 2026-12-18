import { Effect, Match, Option, pipe, Predicate } from 'effect'
import { format } from 'fp-ts-routing'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as L from 'logger-fp-ts'
import { ContactEmailAddresses } from '../../Domain/ContactEmailAddresses/index.ts'
import {
  maybeGetAvatar,
  maybeGetCareerStage,
  maybeGetLanguages,
  maybeGetLocation,
  maybeGetResearchInterests,
  maybeIsOpenForRequests,
  Prereviewers,
} from '../../Domain/Prereviewers/index.ts'
import type { EnvFor } from '../../Fpts.ts'
import type { SupportedLocale } from '../../locales/index.ts'
import { EffectToFpts } from '../../RefactoringUtilities/index.ts'
import { myDetailsMatch } from '../../routes.ts'
import { maybeGetSlackUser } from '../../slack-user.ts'
import { getUserOnboarding, saveUserOnboarding } from '../../user-onboarding.ts'
import type { User } from '../../user.ts'
import { havingProblemsPage } from '../http-error.ts'
import { LogInResponse } from '../Response/index.ts'
import { createPage } from './my-details-page.ts'

export type Env = EnvFor<typeof myDetails>

export const myDetails = ({ locale, user }: { locale: SupportedLocale; user?: User }) =>
  pipe(
    RTE.fromNullable('no-session' as const)(user),
    RTE.chainW(user =>
      pipe(
        RTE.Do,
        RTE.let('locale', () => locale),
        RTE.apSW(
          'publicPersona',
          EffectToFpts.toReaderTaskEither(
            Effect.gen(function* () {
              const prereviewers = yield* Prereviewers
              return yield* prereviewers.getPublicPersona(user.orcid)
            }),
          ),
        ),
        RTE.apSW(
          'pseudonymPersona',
          EffectToFpts.toReaderTaskEither(
            Effect.gen(function* () {
              const prereviewers = yield* Prereviewers
              return yield* prereviewers.getPseudonymPersona(user.orcid)
            }),
          ),
        ),
        RTE.apSW('userOnboarding', getUserOnboarding(user.orcid)),
        RTE.apSW(
          'orcidConnection',
          EffectToFpts.toReaderTaskEither(
            pipe(
              Prereviewers.getOrcidRecordConnection(user.orcid),
              Effect.map(Predicate.isTagged('Connected')),
              Effect.catchTag('OrcidRecordHasNeverBeenConnected', () => Effect.succeed(false)),
            ),
          ),
        ),
        RTE.apSW('avatar', pipe(maybeGetAvatar(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW('slackUser', pipe(maybeGetSlackUser(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW(
          'contactEmailAddress',
          EffectToFpts.toReaderTaskEither(
            Effect.gen(function* () {
              const contactEmailAddresses = yield* ContactEmailAddresses
              return yield* Effect.map(contactEmailAddresses.getContactEmailAddress(user.orcid), Option.some)
            }).pipe(Effect.catchTag('ContactEmailAddressIsNotFound', () => Effect.succeedNone)),
          ),
        ),
        RTE.apSW('openForRequests', pipe(maybeIsOpenForRequests(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW('careerStage', pipe(maybeGetCareerStage(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW('researchInterests', pipe(maybeGetResearchInterests(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW('location', pipe(maybeGetLocation(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW('languages', pipe(maybeGetLanguages(user.orcid), RTE.map(Option.fromNullishOr))),
        RTE.apSW(
          'requestedReviewNotifications',
          EffectToFpts.toReaderTaskEither(
            Effect.gen(function* () {
              const prereviewers = yield* Prereviewers

              return yield* Effect.map(
                prereviewers.hasAPrereviewerOptedInToNotificationsForReviewsPublishedInResponseToRequests(user.orcid),
                Match.valueTags({ HasOptedIn: () => true, HasNotOptedIn: () => false, HasOptedOut: () => false }),
              )
            }),
          ),
        ),
      ),
    ),
    RTE.chainFirstW(({ publicPersona, userOnboarding }) =>
      userOnboarding.seenMyDetailsPage
        ? RTE.of(undefined)
        : saveUserOnboarding(publicPersona.orcidId, { seenMyDetailsPage: true }),
    ),
    RTE.orElseFirstW(error =>
      error === 'no-session'
        ? RTE.of(undefined)
        : RTE.rightReaderIO(pipe({ error: error as never }, L.errorP('Unable load My Details page'))),
    ),
    RTE.match(
      error =>
        Match.value(error).pipe(
          Match.tag('UnableToGetPersona', 'UnableToQuery', 'UnknownPrereviewer', () => havingProblemsPage(locale)),
          Match.literalsExhaustive({
            'no-session': () => LogInResponse({ location: format(myDetailsMatch.formatter, {}) }),
            unavailable: () => havingProblemsPage(locale),
          }),
        ),
      createPage,
    ),
  )
