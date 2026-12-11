import { Effect, Match, UndefinedOr } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints, PreprintTitle } from '../../Preprints/index.ts'
import { ReviewRequestCannotBeAcknowledged } from '../Errors.ts'
import type { ReviewRequestToAcknowledgeDetails } from './Query.ts'
import type { ReviewRequestToAcknowledge } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToAcknowledge.Enrich')(function* (
  details: ReviewRequestToAcknowledgeDetails,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToAcknowledge: details =>
      Effect.flatMap(
        preprints.getPreprintTitle(details.preprintId),
        Match.valueTags({
          PreprintTitle: Effect.succeed,
          WithdrawnPreprintTitle: withdrawnPreprint =>
            UndefinedOr.match(withdrawnPreprint.title, {
              onUndefined: () => new ReviewRequestCannotBeAcknowledged({ cause: withdrawnPreprint }),
              onDefined: title =>
                Effect.succeed(
                  PreprintTitle({ id: withdrawnPreprint.id, language: title.language, title: title.text }),
                ),
            }),
        }),
      ),
    ReviewRequestForADatasetToAcknowledge: details => datasets.getDatasetTitle(details.datasetId),
  })

  return { requester: details.requester, subject } satisfies ReviewRequestToAcknowledge
})
