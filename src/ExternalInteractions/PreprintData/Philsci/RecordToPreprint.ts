import { Array, Option, pipe, Predicate, Result, String } from 'effect'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type { Philsci } from '../../../ExternalApis/index.ts'
import { sanitizeHtml } from '../../../html.ts'
import { Name } from '../../../types/Name.ts'

export const RecordToPreprint = (
  id: Preprints.PhilsciPreprintId,
  record: Philsci.Record | Philsci.DeletedRecord,
): Result.Result<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsUnavailable
> =>
  Result.gen(function* () {
    if (record._tag === 'DeletedRecord') {
      return Preprints.WithdrawnPreprint({ id })
    }

    if (!Array.contains(record.header.setSpecs, 'types=pittpreprint')) {
      return yield* Result.fail(
        new Preprints.NotAPreprint({
          cause: {
            type: Option.getOrUndefined(
              Array.findFirst(record.header.setSpecs, setSpec =>
                Option.map(Option.liftPredicate(setSpec, String.startsWith('types=')), String.slice(6)),
              ),
            ),
          },
        }),
      )
    }

    const authors = pipe(
      record.metadata.names,
      Array.filter(name => Array.contains(name.roles, 'author')),
      Array.map(name => Array.join(Array.filter([name.given, name.family], Predicate.isNotUndefined), ' ')),
      Array.filter(String.isNonEmpty),
    )

    if (!Array.isReadonlyArrayNonEmpty(authors)) {
      return yield* Result.fail(new Preprints.PreprintIsUnavailable({ cause: 'No authors' }))
    }

    return Preprints.Preprint({
      id,
      posted: record.metadata.dateIssued ?? record.header.datestamp.toZonedDateTimeISO('UTC').toPlainDate(),
      authors: Array.map(authors, author => ({ name: Name(author) })),
      title: {
        language: 'en' as const,
        text: sanitizeHtml(record.metadata.title, { allowBlockLevel: false }),
      },
      abstract:
        record.metadata.abstract !== undefined
          ? {
              language: 'en' as const,
              text: sanitizeHtml(`<p>${record.metadata.abstract}</p>`),
            }
          : undefined,
      url: new URL(`https://philsci-archive.pitt.edu/id/eprint/${id.value}`),
    })
  })
