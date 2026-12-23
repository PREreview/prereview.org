import { Array, Effect, Match, Option, pipe, Record, Struct } from 'effect'
import { LanguageDetection } from '../../../../ExternalInteractions/index.ts'
import { OpenAlexWorks } from '../../../../ExternalInteractions/OpenAlexWorks/index.ts'
import { isUserSelectableLanguage } from '../../../../locales/index.ts'
import type { Uuid } from '../../../../types/index.ts'
import * as Preprints from '../../../Preprints/index.ts'
import * as Errors from '../../Errors.ts'
import type { PreprintReviewToCategorize } from '../../GetPreprintReviewToCategorize/index.ts'
import { PreprintReviews } from '../../PreprintReviews.ts'

export const CategorizePreprintReview = Effect.fn('PreprintReviews.categorizePreprintReview')(
  function* (preprintReviewId: Uuid.Uuid) {
    const { preprintId, content } = yield* PreprintReviews.getPreprintReviewToCategorize(preprintReviewId)

    const { language, topics } = yield* Effect.all(
      {
        language: getLanguage(preprintId, content),
        topics: getTopics(preprintId),
      },
      { concurrency: 'unbounded' },
    )

    yield* PreprintReviews.categorizePreprintReview({ preprintReviewId, language, topics })
  },
  Effect.catch(error => new Errors.FailedToCategorizePreprintReview({ cause: error })),
)

const getLanguage = Effect.fnUntraced(function* (
  preprintId: Preprints.IndeterminatePreprintId,
  content: PreprintReviewToCategorize['content'],
) {
  const text = textToDetect(content)

  return yield* Option.match(text, {
    onNone: () => getPreprintLanguage(preprintId),
    onSome: LanguageDetection.detectLanguage,
  })
})

const getPreprintLanguage = Effect.fnUntraced(function* (preprintId: Preprints.IndeterminatePreprintId) {
  const title = yield* Preprints.getPreprintTitle(preprintId)

  const language = Match.valueTags(title, {
    PreprintTitle: ({ language }) => Option.some(language),
    WithdrawnPreprintTitle: ({ title }) => Option.fromUndefinedOr(title?.language),
  })

  return Option.getOrElse(Option.filter(language, isUserSelectableLanguage), () => 'en' as const)
})

const getTopics = Effect.fnUntraced(function* (preprintId: Preprints.IndeterminatePreprintId) {
  const id = yield* Preprints.getPreprintId(preprintId)

  if (!Preprints.hasDoi(id)) {
    return []
  }

  return yield* pipe(
    OpenAlexWorks.getTopics(id),
    Effect.retry({ times: 2 }),
    Effect.catch(error =>
      pipe(
        Effect.logError('Unable to get topics for a preprint review'),
        Effect.annotateLogs({ error }),
        Effect.as([]),
      ),
    ),
  )
})

const textToDetect = Match.typeTags<PreprintReviewToCategorize['content']>()({
  Full: ({ text }) => Option.some(text),
  Structured: content =>
    Array.match(Array.getSomes(Array.map(Record.values(Struct.omit(content, ['_tag'])), ({ comment }) => comment)), {
      onEmpty: Option.none,
      onNonEmpty: comments => Option.some(Array.join(comments, '\n\n')),
    }),
})
