import { Effect, pipe } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { Ktisis } from '../../../ExternalApis/Ktisis/index.ts'
import type * as LanguageDetection from '../../LanguageDetection/index.ts'
import { DSpaceObjectToPreprint } from './DSpaceObjectToPreprint.ts'

export const getPreprintFromKtisis = (
  id: Preprints.KtisisPreprintId,
): Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsNotFound | Preprints.PreprintIsUnavailable,
  Ktisis | LanguageDetection.LanguageDetection
> =>
  pipe(
    Ktisis.find(id.value),
    Effect.andThen(object => DSpaceObjectToPreprint(id, object)),
    Effect.catchTags({
      DSpaceObjectIsNotFound: error => new Preprints.PreprintIsNotFound({ cause: error }),
      DSpaceObjectIsUnavailable: error => new Preprints.PreprintIsUnavailable({ cause: error }),
    }),
    Effect.tapErrorTag('PreprintIsUnavailable', error =>
      Effect.logError('Failed to get preprint from Ktisis').pipe(Effect.annotateLogs({ error })),
    ),
  )
