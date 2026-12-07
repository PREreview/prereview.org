import { Effect, Match } from 'effect'
import { Preprints } from '../../Preprints/index.ts'
import { getPersonaName, Prereviewers } from '../../Prereviewers/index.ts'
import type { ReviewRequestToShareOnTheCommunitySlackDetails } from './Query.ts'
import type { ReviewRequestToShareOnTheCommunitySlack } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToShareOnTheCommunitySlack.Enrich')(function* (
  details: ReviewRequestToShareOnTheCommunitySlackDetails,
) {
  const preprints = yield* Preprints

  const { author, preprint } = yield* Effect.all(
    {
      author: Match.valueTags(details.author, {
        Prereviewer: author => Effect.map(Prereviewers.getPersona(author), getPersonaName),
        Requester: author => Effect.succeed(author.name),
      }),
      preprint: preprints.getPreprint(details.preprintId),
    },
    { concurrency: 'unbounded' },
  )

  return {
    _tag: 'ReviewRequestForAPreprintToShare',
    author,
    preprint,
  } satisfies ReviewRequestToShareOnTheCommunitySlack
})
