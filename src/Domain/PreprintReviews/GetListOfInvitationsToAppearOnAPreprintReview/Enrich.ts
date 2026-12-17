import { Data, Effect, Match } from 'effect'
import * as Preprints from '../../Preprints/index.ts'
import * as Prereviewers from '../../Prereviewers/index.ts'
import type { InvitationsToAppearDetails } from './Query.ts'
import type { InvitationsToAppear } from './Types.ts'

export class PreprintTitleIsUnavailable extends Data.TaggedError('PreprintTitleIsUnavailable') {}

export const Enrich = Effect.fn('PreprintReviews.getListOfInvitationsToAppearOnAPreprintReview.Enrich')(function* (
  details: InvitationsToAppearDetails,
) {
  const { inviter, subject } = yield* Effect.all(
    {
      inviter: Prereviewers.getPersona(details.author),
      subject: Effect.flatMap(Preprints.getPreprintTitle(details.preprintId), toSubject),
    },
    { concurrency: 'unbounded' },
  )

  return { inviter, subject, invitations: details.invitations } satisfies InvitationsToAppear
})

const toSubject = Match.typeTags<Preprints.PreprintTitle | Preprints.WithdrawnPreprintTitle>()({
  PreprintTitle: ({ language, title }) => Effect.succeed({ language, title }),
  WithdrawnPreprintTitle: ({ title }) =>
    title === undefined
      ? Effect.fail(new PreprintTitleIsUnavailable())
      : Effect.succeed({ language: title.language, title: title.text }),
})
