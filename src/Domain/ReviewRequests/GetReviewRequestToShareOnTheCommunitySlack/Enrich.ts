import { Effect, Match } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints, requireNotWithdrawn } from '../../Preprints/index.ts'
import { getPersonaName, Prereviewers } from '../../Prereviewers/index.ts'
import type { ReviewRequestToShareOnTheCommunitySlackDetails } from './Query.ts'
import type { ReviewRequestToShareOnTheCommunitySlack } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToShareOnTheCommunitySlack.Enrich')(function* (
  details: ReviewRequestToShareOnTheCommunitySlackDetails,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const author = Match.valueTags(details.author, {
    Prereviewer: author => Effect.map(Prereviewers.getPersona(author), getPersonaName),
    Requester: author => Effect.succeed(author.name),
  })

  return yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToShare: details =>
      Effect.map(
        Effect.all(
          { author, preprint: Effect.flatMap(preprints.getPreprint(details.preprintId), requireNotWithdrawn) },
          { concurrency: 'unbounded' },
        ),
        ({ author, preprint }): ReviewRequestToShareOnTheCommunitySlack => ({
          _tag: 'ReviewRequestForAPreprintToShare',
          author,
          preprint,
        }),
      ),
    ReviewRequestForADatasetToShare: details =>
      Effect.map(
        Effect.all({ author, dataset: datasets.getDataset(details.datasetId) }, { concurrency: 'unbounded' }),
        ({ author, dataset }): ReviewRequestToShareOnTheCommunitySlack => ({
          _tag: 'ReviewRequestForADatasetToShare',
          author,
          dataset,
        }),
      ),
  })
})
