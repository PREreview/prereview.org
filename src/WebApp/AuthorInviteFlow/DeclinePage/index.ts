import { Effect } from 'effect'
import { Locale } from '../../../Context.ts'
import { AuthorInvites } from '../../../Domain/AuthorInvites/index.ts'
import type { Uuid } from '../../../types/index.ts'
import { HavingProblemsPage } from '../../HavingProblemsPage/index.ts'
import { PageNotFound } from '../../PageNotFound/index.ts'
import type { Response } from '../../Response/index.ts'
import { renderInviteDeclinedPage } from './InviteDeclinedPage.ts'

export const DeclinePage: (input: {
  invitationId: Uuid.Uuid
}) => Effect.Effect<Response, never, AuthorInvites | Locale> = Effect.fn('AuthorInviteFlow.DeclinePage')(
  function* ({ invitationId }) {
    const authorInvites = yield* AuthorInvites
    const locale = yield* Locale

    const hasBeenDeclined = yield* authorInvites.hasInvitationBeenDeclined(invitationId)

    if (!hasBeenDeclined) {
      return yield* PageNotFound
    }

    return renderInviteDeclinedPage({ invitationId, locale })
  },
  Effect.catchTags({
    InvitationNotFound: () => PageNotFound,
    UnableToQuery: () => HavingProblemsPage,
  }),
)
