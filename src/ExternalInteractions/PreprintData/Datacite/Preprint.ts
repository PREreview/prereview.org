import { Array, Effect, flow, Match, Option, pipe, Result, String, Struct, UndefinedOr } from 'effect'
import { Url } from 'effect/http'
import { encode } from 'html-entities'
import type { LanguageCode } from 'iso-639-1'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import {
  AfricarxivZenodoPreprintId,
  fromPreprintDoi,
  LifecycleJournalPreprintId,
  OsfPreprintId,
  ZenodoPreprintId,
} from '../../../Domain/Preprints/index.ts'
import type { Datacite } from '../../../ExternalApis/index.ts'
import { type Html, sanitizeHtml } from '../../../html.ts'
import type { Doi } from '../../../types/Doi.ts'
import { Iso639, OrcidId } from '../../../types/index.ts'
import { Name } from '../../../types/Name.ts'
import * as LanguageDetection from '../../LanguageDetection/index.ts'
import { type DatacitePreprintId, isDoiFromSupportedPublisher } from './PreprintId.ts'

export const recordToPreprint: (
  record: Datacite.Record,
) => Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsUnavailable,
  LanguageDetection.LanguageDetection
> = Effect.fn('Datacite.recordToPreprint')(function* (record) {
  const id = yield* Effect.fromResult(determineDatacitePreprintId(record))

  yield* Effect.fromResult(ensureIsAPreprint(record.types, id))

  const recordLanguage = Iso639.isIso6391(record.language) ? record.language : undefined

  const withdrawnTitle = getWithdrawnTitle(record)

  if (withdrawnTitle !== undefined) {
    return Preprints.WithdrawnPreprint({
      abstract: yield* getAbstract(record.descriptions, id, recordLanguage),
      authors: Result.getOrUndefined(getAuthors(record.creators)),
      id,
      posted: Result.getOrUndefined(getPostedDate(record.dates)),
      title: yield* UndefinedOr.match(withdrawnTitle.title, {
        onUndefined: () => Effect.undefined,
        onDefined: title => getTitle([{ title }], id, recordLanguage),
      }),
    })
  }

  const authors = yield* Effect.fromResult(getAuthors(record.creators))

  const title = yield* getTitle(record.titles, id, recordLanguage)

  const abstract = yield* getAbstract(record.descriptions, id, recordLanguage)

  const posted = yield* Effect.fromResult(getPostedDate(record.dates))

  return Preprints.Preprint({
    abstract,
    authors,
    id,
    posted,
    title,
    url: Url.setProtocol(record.url, 'https'),
  })
})

const determineDatacitePreprintId = (
  record: Datacite.Record,
): Result.Result<DatacitePreprintId, Preprints.PreprintIsUnavailable> =>
  Result.gen(function* () {
    const doi = record.doi

    if (!isDoiFromSupportedPublisher(doi)) {
      return yield* Result.fail(new Preprints.PreprintIsUnavailable({ cause: doi }))
    }

    const indeterminateId = fromPreprintDoi(doi)

    if (indeterminateId._tag === 'OsfOrLifecycleJournalPreprintId') {
      if (record.publisher === 'Lifecycle Journal') {
        return new LifecycleJournalPreprintId({ value: indeterminateId.value }) as Extract<
          LifecycleJournalPreprintId,
          { value: Doi<'17605'> }
        >
      }

      return new OsfPreprintId({ value: indeterminateId.value })
    }

    if (indeterminateId._tag === 'ZenodoOrAfricarxivPreprintId') {
      if (
        Array.some(
          record.relatedIdentifiers,
          ({ relationType, relatedIdentifier }) =>
            relationType === 'IsPartOf' && relatedIdentifier === 'https://zenodo.org/communities/africarxiv',
        )
      ) {
        return new AfricarxivZenodoPreprintId({ value: indeterminateId.value })
      }

      return new ZenodoPreprintId({ value: indeterminateId.value })
    }

    if (indeterminateId._tag === 'AfricarxivFigsharePreprintId' && record.publisher !== 'AfricArXiv') {
      return yield* Result.fail(new Preprints.PreprintIsUnavailable({ cause: doi }))
    }

    return indeterminateId
  })

const ensureIsAPreprint = (
  types: Datacite.Record['types'],
  id: DatacitePreprintId,
): Result.Result<void, Preprints.NotAPreprint> =>
  types.resourceType?.toLowerCase() === 'preprint' ||
  types.resourceTypeGeneral?.toLowerCase() === 'preprint' ||
  (id._tag === 'LifecycleJournalPreprintId' &&
    ['journalarticle', 'studyregistration'].includes(types.resourceTypeGeneral?.toLowerCase() as never)) ||
  (id._tag === 'AfricarxivUbuntunetPreprintId' && types.resourceTypeGeneral?.toLowerCase() === 'text') ||
  (id._tag === 'ArxivPreprintId' && types.resourceTypeGeneral?.toLowerCase() === 'text') ||
  (id._tag === 'ArcadiaSciencePreprintId' && types.resourceTypeGeneral?.toLowerCase() === 'other') ||
  (id._tag === 'RadialPreprintId' && types.resourceTypeGeneral?.toLowerCase() === 'other') ||
  (id._tag === 'ZenodoPreprintId' && types.resourceTypeGeneral?.toLowerCase() === 'conferencepaper')
    ? Result.void
    : Result.fail(new Preprints.NotAPreprint({ cause: types }))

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

// arXiv records a withdrawal as a new version, with a "Withdrawn" date naming it (e.g. "v2; <reason>").
const hasBeenWithdrawnAtItsCurrentVersion = (record: Datacite.Record): boolean =>
  record.version !== undefined &&
  Array.some(
    record.dates,
    ({ dateType, dateInformation }) =>
      dateType === 'Withdrawn' && dateInformation?.match(/^v(\d+)\b/)?.[1] === record.version,
  )

const getWithdrawnTitle = (record: Datacite.Record): { title: string | undefined } | undefined => {
  const title = record.titles[0].title

  const withdrawnTitle = removeWithdrawalStamp(title)

  if (withdrawnTitle !== undefined) {
    return withdrawnTitle
  }

  if (hasBeenWithdrawnAtItsCurrentVersion(record)) {
    return { title }
  }

  return undefined
}

const getPostedDate = (
  dates: Datacite.Record['dates'],
): Result.Result<Preprints.Preprint['posted'], Preprints.PreprintIsUnavailable> =>
  pipe(
    Option.none(),
    Option.orElse(() => Array.findFirst(dates, ({ dateType }) => dateType === 'Submitted')),
    Option.orElse(() => Array.findFirst(dates, ({ dateType }) => dateType === 'Created')),
    Option.orElse(() => Array.findFirst(dates, ({ dateType }) => dateType === 'Issued')),
    Option.andThen(Struct.get('date')),
    Option.andThen(date => (date instanceof Temporal.Instant ? date.toZonedDateTimeISO('UTC').toPlainDate() : date)),
    Option.filter(
      date => date instanceof Temporal.PlainDate || date instanceof Temporal.PlainYearMonth || typeof date === 'number',
    ),
    Result.fromOption(() => new Preprints.PreprintIsUnavailable({ cause: { dates } })),
  )

const findOrcid = (creator: Datacite.Record['creators'][number]) =>
  pipe(
    Array.findFirst(creator.nameIdentifiers, ({ nameIdentifierScheme }) => nameIdentifierScheme === 'ORCID'),
    Option.andThen(({ nameIdentifier }) => OrcidId.parse(nameIdentifier)),
    Option.getOrUndefined,
  )

const getAuthors = (
  creators: Datacite.Record['creators'],
): Result.Result<Preprints.Preprint['authors'], Preprints.PreprintIsUnavailable> =>
  Array.match(creators, {
    onEmpty: () => Result.fail(new Preprints.PreprintIsUnavailable({ cause: { creators } })),
    onNonEmpty: creators =>
      Result.succeed(
        Array.map(
          creators,
          flow(
            Match.value,
            Match.when({ name: Match.string }, creator => ({ name: Name(creator.name), orcid: findOrcid(creator) })),
            Match.when({ givenName: Match.string, familyName: Match.string }, creator => ({
              name: Name(`${creator.givenName} ${creator.familyName}`),
              orcid: findOrcid(creator),
            })),
            Match.exhaustive,
          ),
        ),
      ),
  })

const getTitle: (
  titles: Datacite.Record['titles'],
  id: DatacitePreprintId,
  recordLanguage?: LanguageCode,
) => Effect.Effect<Preprints.Preprint['title'], Preprints.PreprintIsUnavailable, LanguageDetection.LanguageDetection> =
  Effect.fnUntraced(
    function* (titles, id, recordLanguage) {
      const text = sanitizeHtml(titles[0].title, { allowBlockLevel: false })

      const language = yield* Effect.catchTag(
        detectLanguageForServer({ id, text, recordLanguage }),
        'UnableToDetectLanguage',
        error => new Preprints.PreprintIsUnavailable({ cause: error }),
      )

      return {
        language,
        text,
      }
    },
    Effect.annotateSpans({ text: 'title' }),
  )

const getAbstract: (
  descriptions: Datacite.Record['descriptions'],
  id: DatacitePreprintId,
  recordLanguage?: LanguageCode,
) => Effect.Effect<Preprints.Preprint['abstract'], never, LanguageDetection.LanguageDetection> = Effect.fnUntraced(
  function* (descriptions, id, recordLanguage) {
    const abstract = Option.getOrUndefined(
      Array.findFirst(descriptions, ({ descriptionType }) => descriptionType === 'Abstract'),
    )

    if (!abstract) {
      return
    }

    const text = pipe(
      Match.value(id),
      Match.tag('ZenodoPreprintId', () =>
        sanitizeHtml(`<p>${encode(abstract.description).replaceAll(/\s*\n\n\s*/g, '</p>\n\n<p>')}</p>`),
      ),
      Match.orElse(() => sanitizeHtml(`<p>${abstract.description.replaceAll(/\s*\n\n\s*/g, '</p>\n\n<p>')}</p>`)),
    )

    return yield* Effect.match(detectLanguageForServer({ id, text, recordLanguage }), {
      onSuccess: language => ({ language, text }),
      onFailure: () => undefined,
    })
  },
  Effect.annotateSpans({ text: 'abstract' }),
)

const detectLanguageForServer = ({
  id,
  text,
  recordLanguage,
}: {
  id: DatacitePreprintId
  text: Html
  recordLanguage?: LanguageCode
}): Effect.Effect<LanguageCode, LanguageDetection.UnableToDetectLanguage, LanguageDetection.LanguageDetection> =>
  Match.valueTags(id, {
    AfricarxivFigsharePreprintId: () => LanguageDetection.detectLanguageFrom(['en', 'fr'], text, recordLanguage),
    AfricarxivUbuntunetPreprintId: () => LanguageDetection.detectLanguageFrom(['en', 'fr'], text, recordLanguage),
    AfricarxivZenodoPreprintId: () => LanguageDetection.detectLanguageFrom(['en', 'fr'], text, recordLanguage),
    ArcadiaSciencePreprintId: () => Effect.succeed('en' as const),
    ArxivPreprintId: () => Effect.succeed('en' as const),
    LifecycleJournalPreprintId: () => Effect.succeed('en' as const),
    OsfPreprintId: () => LanguageDetection.detectLanguage(text, recordLanguage),
    PsychArchivesPreprintId: () => LanguageDetection.detectLanguageFrom(['de', 'en'], text, recordLanguage),
    RadialPreprintId: () => Effect.succeed('en' as const),
    ZenodoPreprintId: () => LanguageDetection.detectLanguage(text, recordLanguage),
  })
