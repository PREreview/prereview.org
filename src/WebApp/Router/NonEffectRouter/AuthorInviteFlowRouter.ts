import { pipe } from 'effect'
import * as P from 'fp-ts-routing'
import { concatAll } from 'fp-ts/lib/Monoid.js'
import * as T from 'fp-ts/lib/Task.js'
import * as Routes from '../../../routes.ts'
import type { Uuid } from '../../../types/index.ts'
import * as Response from '../../Response/index.ts'
import type { Env } from './index.ts'

const redirectTo =
  (route: (params: { invitationId: Uuid.Uuid }) => string) =>
  ({ id }: { id: Uuid.Uuid }) =>
  () =>
    T.of<Response.Response>(Response.RedirectResponse({ location: route({ invitationId: id }) }))

const toStartNow = redirectTo(Routes.AuthorInviteStartNow.href)

const toDecline = redirectTo(Routes.AuthorInviteDecline.href)

const toAcceptInvite = redirectTo(Routes.AuthorInviteAcceptInvite.href)

export const AuthorInviteFlowRouter = pipe(
  [
    pipe(Routes.authorInviteMatch.parser, P.map(toStartNow)),
    pipe(Routes.authorInviteDeclineMatch.parser, P.map(toDecline)),
    pipe(Routes.authorInviteStartMatch.parser, P.map(toAcceptInvite)),
    pipe(Routes.authorInviteEnterEmailAddressMatch.parser, P.map(toAcceptInvite)),
    pipe(Routes.authorInviteNeedToVerifyEmailAddressMatch.parser, P.map(toAcceptInvite)),
    pipe(Routes.authorInvitePersonaMatch.parser, P.map(toAcceptInvite)),
    pipe(Routes.authorInviteCheckMatch.parser, P.map(toAcceptInvite)),
    pipe(Routes.authorInvitePublishedMatch.parser, P.map(toAcceptInvite)),
  ],
  concatAll(P.getParserMonoid()),
) satisfies P.Parser<(env: Env) => T.Task<Response.Response>>
