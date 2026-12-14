import { Effect } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import { Philsci } from '../../../ExternalApis/index.ts'
import { RecordToPreprint } from './RecordToPreprint.ts'

export const getPreprintFromPhilsci = (
  id: Preprints.PhilsciPreprintId,
): Effect.Effect<
  Preprints.Preprint,
  Preprints.NotAPreprint | Preprints.PreprintIsNotFound | Preprints.PreprintIsUnavailable,
  Philsci.Philsci
> =>
  Effect.gen(function* () {
    const record = yield* Philsci.getRecord(id.value)

    if (record._tag === 'DeletedRecord') {
      return yield* new Preprints.PreprintIsNotFound({ cause: record })
    }

    return yield* Effect.fromResult(RecordToPreprint(id, record))
  }).pipe(
    Effect.catchTag('IdDoesNotExist', error => new Preprints.PreprintIsNotFound({ cause: error })),
    Effect.catchTag(
      ['HttpClientError', 'OaiPmhError', 'SchemaError', 'XmlError'],
      error => new Preprints.PreprintIsUnavailable({ cause: error }),
    ),
    Effect.tapErrorTag('PreprintIsUnavailable', error =>
      Effect.logError('Failed to get preprint from PhilSci-Archive').pipe(Effect.annotateLogs({ error })),
    ),
  )
