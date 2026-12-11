import { Array, Effect, flow, Number, Option, pipe, Record, String, Struct, UndefinedOr } from 'effect'
import { encode } from 'html-entities'
import type { LanguageCode } from 'iso-639-1'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type { OpenAlex } from '../../../ExternalApis/index.ts'
import { type Html, sanitizeHtml } from '../../../html.ts'
import { Iso639 } from '../../../types/index.ts'
import * as LanguageDetection from '../../LanguageDetection/index.ts'

export const workToPreprint = (
  id: Preprints.PreprintIdWithDoi,
): ((
  work: OpenAlex.Work,
) => Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsUnavailable,
  LanguageDetection.LanguageDetection
>) =>
  Effect.fn('OpenAlex.workToPreprint')(function* (work) {
    if (work.type !== 'preprint') {
      return yield* new Preprints.NotAPreprint({ cause: work.type })
    }

    const authors = Array.map(work.authorships, ({ author, raw_author_name }) => ({
      name: Option.getOrElse(author.display_name, () => raw_author_name),
      ...Option.match(author.orcid, { onNone: () => ({}), onSome: orcid => ({ orcid }) }),
    }))

    const workLanguage = Option.filter(work.language, Iso639.isIso6391)

    if (work.is_pulled) {
      const title = UndefinedOr.match(removeWithdrawalStamp(work.title), {
        onUndefined: () => work.title,
        onDefined: Struct.get('title'),
      })

      return Preprints.WithdrawnPreprint({
        abstract: yield* getAbstract(work, workLanguage),
        authors: Array.isReadonlyArrayNonEmpty(authors) ? authors : undefined,
        id,
        posted: work.publication_date,
        title: yield* UndefinedOr.match(title, {
          onUndefined: () => Effect.undefined,
          onDefined: title => getTitle(title, workLanguage),
        }),
      })
    }

    if (!Array.isReadonlyArrayNonEmpty(authors)) {
      return yield* new Preprints.PreprintIsUnavailable({ cause: 'no authors' })
    }

    return Preprints.Preprint({
      abstract: yield* getAbstract(work, workLanguage),
      authors,
      id,
      posted: work.publication_date,
      title: yield* getTitle(work.title, workLanguage),
      url: new URL(`https://doi.org/${id.value}`),
    })
  })

const getTitle = (
  title: string,
  workLanguage: Option.Option<LanguageCode>,
): Effect.Effect<Preprints.Preprint['title'], Preprints.PreprintIsUnavailable, LanguageDetection.LanguageDetection> => {
  const text = sanitizeHtml(title, { allowBlockLevel: false })

  return pipe(
    Effect.annotateSpans(getLanguage(text, workLanguage), { text: 'title' }),
    Effect.map(language => ({ language, text })),
    Effect.catchTag('UnableToDetectLanguage', error => new Preprints.PreprintIsUnavailable({ cause: error })),
  )
}

const getAbstract = (
  work: OpenAlex.Work,
  workLanguage: Option.Option<LanguageCode>,
): Effect.Effect<Preprints.Preprint['abstract'], never, LanguageDetection.LanguageDetection> =>
  Option.match(
    Option.filter(work.abstract_inverted_index, invertedIndex => !Record.isEmptyReadonlyRecord(invertedIndex)),
    {
      onNone: () => Effect.undefined,
      onSome: invertedIndex => {
        const text = sanitizeHtml(`<p>${encode(TextFromInvertedIndex(invertedIndex))}</p>`)

        return Effect.match(Effect.annotateSpans(getLanguage(text, workLanguage), { text: 'abstract' }), {
          onSuccess: language => ({ language, text }),
          onFailure: () => undefined,
        })
      },
    },
  )

// Servers mark withdrawn preprints in their titles in many ways: as the whole title, or as a stamp before it.
const wholeTitleWithdrawalStamp =
  /^\s*[[(]?(?:withdrawn?|removed|withdrawn preprint|removed due to policy violations?)[\])]?\.?\s*$/i
const withdrawnTitleStamps = [
  /^\s*[[(](?:withdrawn|retracted|removed)[\])]\s*(?:[:\-–—]\s*)?/i,
  // Only capitals for "REMOVED", as "Removed: …" can be a real title. A hyphen needs a space before it, as
  // "Withdrawn-state …" can be a real title too.
  /^\s*(?:WITHDRAWN|Withdrawn|withdrawn|RETRACTED|Retracted|REMOVED)(?:\s*[:–—]\s*|\s+-\s*|\s*$)/,
]

const removeWithdrawalStamp = (title: string): { title: string | undefined } | undefined => {
  if (wholeTitleWithdrawalStamp.test(title)) {
    return { title: undefined }
  }

  return pipe(
    Array.findFirst(withdrawnTitleStamps, stamp => stamp.test(title)),
    Option.map(stamp => ({
      title: pipe(title.replace(stamp, '').trim(), Option.liftPredicate(String.isNonEmpty), Option.getOrUndefined),
    })),
    Option.getOrUndefined,
  )
}

const getLanguage = (
  text: Html,
  workLanguage: Option.Option<LanguageCode>,
): Effect.Effect<LanguageCode, LanguageDetection.UnableToDetectLanguage, LanguageDetection.LanguageDetection> =>
  LanguageDetection.detectLanguage(text, Option.getOrUndefined(workLanguage))

const TextFromInvertedIndex: (invertedIndex: Record.ReadonlyRecord<string, ReadonlyArray<number>>) => string = flow(
  Record.toEntries,
  Array.flatMap(([word, positions]) => Array.map(positions, position => ({ position, word }))),
  Array.sortWith(Struct.get('position'), Number.Order),
  Array.map(Struct.get('word')),
  Array.join(' '),
)
