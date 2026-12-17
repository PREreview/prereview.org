import { Effect } from 'effect'
import * as Datasets from '../../../Datasets/index.ts'
import * as Prereviewers from '../../../Prereviewers/index.ts'
import type { InvitationsToAppearDetails } from './Query.ts'
import type { InvitationsToAppear } from './Types.ts'

export const Enrich = Effect.fn('DatasetReviews.getDataForAuthorInviteEmails.Enrich')(function* (
  details: InvitationsToAppearDetails,
) {
  const { inviter, dataset } = yield* Effect.all(
    {
      inviter: Prereviewers.getPersona(details.author),
      dataset: Datasets.getDataset(details.datasetId),
    },
    { concurrency: 'unbounded' },
  )

  return {
    inviter,
    subject: { language: dataset.title.language, title: dataset.title.text },
    invitations: details.invitations,
  } satisfies InvitationsToAppear
})
