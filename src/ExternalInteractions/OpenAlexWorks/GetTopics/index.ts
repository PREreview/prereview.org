import { Array, Effect, Match, Option, pipe, Schema } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { OpenAlex } from '../../../ExternalApis/index.ts'
import { TopicIdFromOpenAlexUrlSchema, type TopicId } from '../../../types/Topic.ts'
import { TextFromWork } from '../TextFromWork.ts'
import { TopicsFromWork } from './TopicsFromWork.ts'

export const GetTopics = (
  preprintId: Preprints.PreprintIdWithDoi,
): Effect.Effect<
  ReadonlyArray<TopicId>,
  OpenAlex.WorkIsNotFound | OpenAlex.WorkIsUnavailable,
  OpenAlex.OpenAlex | Preprints.Preprints
> =>
  pipe(
    OpenAlex.getWork(preprintId.value),
    Effect.timeout('2 seconds'),
    Effect.map(TopicsFromWork),
    Effect.catchTag('WorkIsNotFound', () => GetTopicsFromText(preprintId)),
    Effect.andThen(
      Effect.fnUntraced(function* (maybeTopics) {
        const topics = Array.getSomes(maybeTopics)

        if (maybeTopics.length > topics.length) {
          yield* Effect.logError('Unable to decode some topics for a DOI').pipe(
            Effect.annotateLogs({ doi: preprintId.value }),
          )
        }

        return topics
      }),
    ),
    Effect.catchTag('TimeoutError', error => new OpenAlex.WorkIsUnavailable({ cause: error })),
    Effect.withSpan('OpenAlexWorks.getTopics', { attributes: { preprintId } }),
  )

const GetTopicsFromText = (preprintId: Preprints.PreprintIdWithDoi) =>
  pipe(
    Effect.logInfo('Work not found in OpenAlex; getting topics from its text'),
    Effect.andThen(Preprints.getPreprint(preprintId)),
    Effect.map(
      Match.valueTags({
        Preprint: TextFromWork,
        WithdrawnPreprint: () => Option.none(),
      }),
    ),
    Effect.andThen(
      Option.match({
        onNone: () => Effect.succeed([]),
        onSome: text =>
          Effect.map(OpenAlex.getTopicsForText(text), ({ topics }) =>
            Array.map(topics, topic => Schema.decodeOption(TopicIdFromOpenAlexUrlSchema)(topic.id)),
          ),
      }),
    ),
    Effect.timeout('2 seconds'),
    Effect.catchTag('PreprintIsNotFound', error => new OpenAlex.WorkIsNotFound({ cause: error })),
    Effect.catchTag(
      ['PreprintIsUnavailable', 'TextTopicsAreUnavailable'],
      error => new OpenAlex.WorkIsUnavailable({ cause: error }),
    ),
    Effect.withSpan('OpenAlexWorks.getTopicsFromText', { attributes: { preprintId } }),
  )
