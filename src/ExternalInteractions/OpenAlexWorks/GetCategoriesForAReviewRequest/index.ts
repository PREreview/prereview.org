import { Array, Data, Effect, Filter, Match, Option, pipe, Schema } from 'effect'
import * as Datasets from '../../../Domain/Datasets/index.ts'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { OpenAlex } from '../../../ExternalApis/index.ts'
import { TopicIdFromOpenAlexUrlSchema, type TopicId } from '../../../types/Topic.ts'
import { TextFromWork } from '../TextFromWork.ts'

export interface CategoriesForAReviewRequest {
  readonly topics: ReadonlyArray<TopicId>
}

export class CategoriesAreNotAvailable extends Data.TaggedError('CategoriesAreNotAvailable')<{
  cause?: unknown
}> {}

export const GetCategoriesForAReviewRequest = (id: Preprints.IndeterminatePreprintId | Datasets.DatasetId) =>
  pipe(
    Match.value(id),
    Match.tag('KtisisPreprintId', 'PhilsciPreprintId', () => Effect.fail('no DOI available')),
    Match.orElse(id =>
      pipe(
        OpenAlex.getWork(id.value),
        Effect.map(work => work.topics),
        Effect.catchTag('WorkIsNotFound', () => GetTopicsFromText(id)),
      ),
    ),
    Effect.map(
      topics =>
        ({
          topics: Array.filterMap(
            topics,
            Filter.fromPredicateOption(({ id }) => Schema.decodeOption(TopicIdFromOpenAlexUrlSchema)(id)),
          ),
        }) satisfies CategoriesForAReviewRequest,
    ),
    Effect.catch(error => new CategoriesAreNotAvailable({ cause: error })),
    Effect.withSpan('OpenAlexWorks.getCategoriesForAReviewRequest', { attributes: { id } }),
  )

const GetTopicsFromText = (id: Preprints.IndeterminatePreprintIdWithDoi | Datasets.DatasetId) =>
  Effect.gen(function* () {
    yield* Effect.logInfo('Work not found in OpenAlex; getting topics from its text')

    const text = isDatasetId(id)
      ? TextFromWork(yield* Datasets.getDataset(id))
      : Match.valueTags(yield* Preprints.getPreprint(id), {
          Preprint: TextFromWork,
          WithdrawnPreprint: () => Option.none(),
        })

    if (Option.isNone(text)) {
      return []
    }

    const textTopics = yield* OpenAlex.getTopicsForText(text.value)

    return textTopics.topics
  }).pipe(Effect.withSpan('OpenAlexWorks.getTopicsFromText', { attributes: { id } }))

const isDatasetId = Schema.is(Datasets.DatasetId)
