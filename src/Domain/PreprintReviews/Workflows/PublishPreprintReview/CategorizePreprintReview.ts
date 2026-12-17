import { Array, Effect, Match, pipe, Record, Struct } from 'effect'
import { LanguageDetection } from '../../../../ExternalInteractions/index.ts'
import { OpenAlexWorks } from '../../../../ExternalInteractions/OpenAlexWorks/index.ts'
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
        language: LanguageDetection.detectLanguage(textToDetect(content)),
        topics: getTopics(preprintId),
      },
      { concurrency: 'unbounded' },
    )

    yield* PreprintReviews.categorizePreprintReview({ preprintReviewId, language, topics })
  },
  Effect.catch(error => new Errors.FailedToCategorizePreprintReview({ cause: error })),
)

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
  Full: ({ text }) => text,
  Structured: content =>
    Array.join(
      Array.getSomes(Array.map(Record.values(Struct.omit(content, ['_tag'])), ({ comment }) => comment)),
      '\n\n',
    ),
})
