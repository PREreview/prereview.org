import { Array, Console, Effect, Filter, Option } from 'effect'
import { Command } from 'effect/cli'
import { Preprints } from '../Domain/Preprints/index.ts'
import { ReviewRequestQueries } from '../Domain/ReviewRequests/index.ts'
import { Embeddings } from '../Embeddings/index.ts'

const program = Effect.fnUntraced(function* () {
  const reviewRequestQueries = yield* ReviewRequestQueries
  const preprints = yield* Preprints
  const embeddings = yield* Embeddings

  yield* Console.log('Populating')

  const reviewRequests = yield* reviewRequestQueries.listAllPublishedReviewRequestsForStats()

  const worksWithRequests = yield* Effect.forEach(
    reviewRequests,
    Effect.fnUntraced(
      function* (reviewRequest) {
        const preprint = yield* preprints.getPreprint(reviewRequest.preprintId)
        return Option.some({
          preprintId: preprint.id,
          title: preprint.title.text.value,
          abstract: preprint.abstract ? preprint.abstract.text.value : '',
          authors: Array.filterMap(
            preprint.authors,
            Filter.fromPredicateOption(author => Option.fromNullishOr(author.orcid)),
          ),
          requestedAt: reviewRequest.published,
          language: reviewRequest.language ?? preprint.title.language,
        })
      },
      (effect, reviewRequest) =>
        Effect.catchTags(effect, {
          PreprintIsNotFound: error =>
            Effect.as(
              Effect.logWarning('Skipping review request as the preprint was not found').pipe(
                Effect.annotateLogs({ preprintId: reviewRequest.preprintId, error }),
              ),
              Option.none(),
            ),
          PreprintIsUnavailable: error =>
            Effect.as(
              Effect.logWarning('Skipping review request as the preprint is unavailable').pipe(
                Effect.annotateLogs({ preprintId: reviewRequest.preprintId, error }),
              ),
              Option.none(),
            ),
        }),
    ),
  )

  yield* embeddings.addRequests(Array.getSomes(worksWithRequests))
})

export const PopulateRequestEmbeddings = Command.make('populate-request-embeddings', {}, program)
