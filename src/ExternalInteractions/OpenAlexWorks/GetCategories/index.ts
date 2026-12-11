import { Effect, Match, Option, pipe } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { OpenAlex } from '../../../ExternalApis/index.ts'
import { TextFromWork } from '../TextFromWork.ts'
import { CategoriesFromWork } from './CategoriesFromWork.ts'

export const GetCategories = (preprintId: Preprints.PreprintIdWithDoi) =>
  pipe(
    OpenAlex.getWork(preprintId.value),
    Effect.timeout('2 seconds'),
    Effect.map(CategoriesFromWork),
    Effect.catchTag('WorkIsNotFound', () => GetCategoriesFromText(preprintId)),
    Effect.catchTag('TimeoutError', error => new OpenAlex.WorkIsUnavailable({ cause: error })),
    Effect.withSpan('OpenAlexWorks.getCategories', { attributes: { preprintId } }),
  )

const GetCategoriesFromText = (preprintId: Preprints.PreprintIdWithDoi) =>
  pipe(
    Effect.logInfo('Work not found in OpenAlex; getting categories from its text'),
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
        onSome: text => Effect.map(OpenAlex.getTopicsForText(text), CategoriesFromWork),
      }),
    ),
    Effect.timeout('2 seconds'),
    Effect.catchTag('PreprintIsNotFound', error => new OpenAlex.WorkIsNotFound({ cause: error })),
    Effect.catchTag(
      ['PreprintIsUnavailable', 'TextTopicsAreUnavailable'],
      error => new OpenAlex.WorkIsUnavailable({ cause: error }),
    ),
    Effect.withSpan('OpenAlexWorks.getCategoriesFromText', { attributes: { preprintId } }),
  )
