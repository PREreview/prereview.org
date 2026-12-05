import { Array, Data, Effect, Filter, Match, Option, pipe, Schema } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { OpenAlex } from '../../../ExternalApis/index.ts'
import { TopicIdFromOpenAlexUrlSchema, type TopicId } from '../../../types/Topic.ts'
import { TextFromPreprint } from '../TextFromPreprint.ts'

export interface CategoriesForAReviewRequest {
  readonly topics: ReadonlyArray<TopicId>
}

export class CategoriesAreNotAvailable extends Data.TaggedError('CategoriesAreNotAvailable')<{
  cause?: unknown
}> {}

export const GetCategoriesForAReviewRequest = (preprintId: Preprints.IndeterminatePreprintId) =>
  pipe(
    Match.value(preprintId),
    Match.tag('PhilsciPreprintId', () => Effect.fail('no DOI available')),
    Match.orElse(preprintId =>
      pipe(
        OpenAlex.getWork(preprintId.value),
        Effect.map(work => work.topics),
        Effect.catchTag('WorkIsNotFound', () => GetTopicsFromText(preprintId)),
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
    Effect.withSpan('OpenAlexWorks.getCategoriesForAReviewRequest', { attributes: { preprintId } }),
  )

const GetTopicsFromText = (preprintId: Preprints.IndeterminatePreprintIdWithDoi) =>
  pipe(
    Effect.logInfo('Work not found in OpenAlex; getting topics from its text'),
    Effect.andThen(Preprints.getPreprint(preprintId)),
    Effect.map(TextFromPreprint),
    Effect.andThen(
      Option.match({
        onNone: () => Effect.succeed([]),
        onSome: text => Effect.map(OpenAlex.getTopicsForText(text), textTopics => textTopics.topics),
      }),
    ),
    Effect.withSpan('OpenAlexWorks.getTopicsFromText', { attributes: { preprintId } }),
  )
