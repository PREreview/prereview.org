import { Effect, flow, Match, pipe, Redacted } from 'effect'
import * as P from 'fp-ts-routing'
import { concatAll } from 'fp-ts/lib/Monoid.js'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import * as T from 'fp-ts/lib/Task.js'
import * as AuthorInviteStore from '../../../AuthorInviteStore.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import * as PreprintReviews from '../../../Domain/PreprintReviews/index.ts'
import { matchPersona } from '../../../Domain/Prereviewers/index.ts'
import { ZenodoRecords } from '../../../ExternalInteractions/index.ts'
import { withEnv } from '../../../Fpts.ts'
import { EffectToFpts } from '../../../RefactoringUtilities/index.ts'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/Uuid.ts'
import {
  authorInvite,
  authorInviteCheck,
  authorInviteDecline,
  authorInviteEnterEmailAddress,
  authorInviteNeedToVerifyEmailAddress,
  authorInvitePersona,
  authorInvitePublished,
  authorInviteStart,
} from '../../author-invite-flow/index.ts'
import { havingProblemsPage } from '../../http-error.ts'
import * as Response from '../../Response/index.ts'
import type { Env } from './index.ts'

export const AuthorInviteFlowRouter = pipe(
  [
    pipe(
      Routes.authorInviteMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteStartNow,
        handler: (env: Env) => authorInvite({ id, locale: env.locale, user: env.loggedInUser }),
      })),
    ),
    pipe(
      Routes.authorInviteDeclineMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteDecline,
        handler: (env: Env) => authorInviteDecline({ id, locale: env.locale, method: env.method }),
      })),
    ),
    pipe(
      Routes.authorInviteStartMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) => authorInviteStart({ id, locale: env.locale, user: env.loggedInUser }),
      })),
    ),
    pipe(
      Routes.authorInviteEnterEmailAddressMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) =>
          authorInviteEnterEmailAddress({
            body: env.body,
            id,
            locale: env.locale,
            method: env.method,
            user: env.loggedInUser,
          }),
      })),
    ),
    pipe(
      Routes.authorInviteNeedToVerifyEmailAddressMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) => authorInviteNeedToVerifyEmailAddress({ id, locale: env.locale, user: env.loggedInUser }),
      })),
    ),
    pipe(
      Routes.authorInvitePersonaMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) =>
          authorInvitePersona({
            body: env.body,
            id,
            locale: env.locale,
            method: env.method,
            user: env.loggedInUser,
          }),
      })),
    ),
    pipe(
      Routes.authorInviteCheckMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) =>
          authorInviteCheck({ id, locale: env.locale, method: env.method, user: env.loggedInUser }),
      })),
    ),
    pipe(
      Routes.authorInvitePublishedMatch.parser,
      P.map(({ id }) => ({
        id,
        newRoute: Routes.AuthorInviteAcceptInvite,
        handler: (env: Env) => authorInvitePublished({ id, locale: env.locale, user: env.loggedInUser }),
      })),
    ),
  ],
  concatAll(P.getParserMonoid()),
  P.map(({ id, newRoute, handler }) => ({
    id,
    newRoute,
    legacyHandler: (env: Env) =>
      handler(env)({
        addAuthorToPrereview: withEnv(
          (id, user, persona) =>
            pipe(
              ZenodoRecords.addAuthorToRecordOnZenodo(id, persona),
              RTE.chainFirstTaskEitherKW(() =>
                EffectToFpts.toTaskEither(
                  AuthorInvites.use(authorInvites =>
                    authorInvites.importAuthorChoices({
                      reviewId: id,
                      orcidId: user.orcidId,
                      persona: matchPersona(persona, {
                        onPublic: () => 'public',
                        onPseudonym: () => 'pseudonym',
                      }),
                      confirmedAt: Temporal.Now.instant(),
                    }),
                  ).pipe(Effect.ignore({ log: true, message: 'Unable to import author choices' })),
                  env.runtime,
                ),
              ),
            ),
          {
            fetch: env.fetch,
            zenodoApiKey: Redacted.value(env.zenodoApiConfig.key),
            zenodoUrl: env.zenodoApiConfig.origin,
          },
        ),
        getPrereview: EffectToFpts.toTaskEitherK(
          flow(
            PreprintReviews.getPreprintReview,
            Effect.catchTag(['PrereviewIsNotFound', 'PrereviewIsUnavailable', 'PrereviewWasRemoved'], () =>
              Effect.fail('unavailable' as const),
            ),
          ),
          env.runtime,
        ),
        getAuthorInvite: EffectToFpts.toTaskEitherK(AuthorInviteStore.get, env.runtime),
        runtime: env.runtime,
        saveAuthorInvite: EffectToFpts.toTaskEitherK(AuthorInviteStore.save, env.runtime),
      }),
  })),
  P.map(
    ({ id, newRoute, legacyHandler }) =>
      (env: Env) =>
        pipe(
          EffectToFpts.toTask(isTheInvitationInTheEventStore(id), env.runtime),
          T.flatMap(isInTheEventStore =>
            Match.value(isInTheEventStore).pipe(
              Match.when(true, () =>
                T.of<Response.Response>(Response.RedirectResponse({ location: newRoute.href({ invitationId: id }) })),
              ),
              Match.when(false, () => legacyHandler(env)),
              Match.when('unavailable', () => T.of<Response.Response>(havingProblemsPage(env.locale))),
              Match.exhaustive,
            ),
          ),
        ),
  ),
) satisfies P.Parser<(env: Env) => T.Task<Response.Response>>

const isTheInvitationInTheEventStore = (invitationId: Uuid) =>
  pipe(
    AuthorInvites.use(authorInvites => authorInvites.getReviewIdForInvitation(invitationId)),
    Effect.as(true),
    Effect.catchTags({
      InvitationNotFound: () => Effect.succeed(false),
      UnableToQuery: () => Effect.succeed('unavailable' as const),
    }),
  )
