import { Effect, pipe } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { Ktisis } from '../../../ExternalApis/Ktisis/index.ts'
import type * as LanguageDetection from '../../LanguageDetection/index.ts'
import { ItemToPreprint } from './ItemToPreprint.ts'

export const getPreprintFromKtisis = (
  id: Preprints.KtisisPreprintId,
): Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsNotFound | Preprints.PreprintIsUnavailable,
  Ktisis | LanguageDetection.LanguageDetection
> =>
  pipe(
    Ktisis.findItemByHandle(id.value),
    Effect.andThen(item => ItemToPreprint(id, item)),
    Effect.catchTags({
      ItemIsNotFound: error => new Preprints.PreprintIsNotFound({ cause: error }),
      ItemIsUnavailable: error => new Preprints.PreprintIsUnavailable({ cause: error }),
      NotAnItem: error => new Preprints.NotAPreprint({ cause: error }),
    }),
    Effect.tapErrorTag('PreprintIsUnavailable', error =>
      Effect.logError('Failed to get preprint from Ktisis').pipe(Effect.annotateLogs({ error })),
    ),
  )
