import { Effect, Match, UndefinedOr } from 'effect'
import { Datasets } from '../../Datasets/index.ts'
import { Preprints, PreprintTitle } from '../../Preprints/index.ts'
import { ReviewRequestCannotBeCategorized } from '../Errors.ts'
import type { ReviewRequestToCategorizeDetails } from './Query.ts'
import type { ReviewRequestToCategorize } from './Types.ts'

export const Enrich = Effect.fn('ReviewRequests.getReviewRequestToCategorize.Enrich')(function* (
  details: ReviewRequestToCategorizeDetails,
) {
  const datasets = yield* Datasets
  const preprints = yield* Preprints

  const subject = yield* Match.valueTags(details, {
    ReviewRequestForAPreprintToCategorize: details =>
      Effect.flatMap(
        preprints.getPreprintTitle(details.preprintId),
        Match.valueTags({
          PreprintTitle: Effect.succeed,
          WithdrawnPreprintTitle: withdrawnPreprint =>
            UndefinedOr.match(withdrawnPreprint.title, {
              onUndefined: () => new ReviewRequestCannotBeCategorized({ cause: withdrawnPreprint }),
              onDefined: title =>
                Effect.succeed(
                  PreprintTitle({ id: withdrawnPreprint.id, language: title.language, title: title.text }),
                ),
            }),
        }),
      ),
    ReviewRequestForADatasetToCategorize: details => datasets.getDatasetTitle(details.datasetId),
  })

  return { subject } satisfies ReviewRequestToCategorize
})
