import { Array, Effect, flow, Match, Option, pipe, Result, String, UndefinedOr } from 'effect'
import { Url } from 'effect/http'
import { decode } from 'html-entities'
import type { LanguageCode } from 'iso-639-1'
import * as Preprints from '../../../Domain/Preprints/index.ts'
import type { Crossref } from '../../../ExternalApis/index.ts'
import { type Html, rawHtml, sanitizeHtml } from '../../../html.ts'
import { transformJatsToHtml } from '../../../jats.ts'
import { Doi, Iso639 } from '../../../types/index.ts'
import { Name } from '../../../types/Name.ts'
import * as LanguageDetection from '../../LanguageDetection/index.ts'
import { type CrossrefPreprintId, isDoiFromSupportedPublisher } from './PreprintId.ts'

const determineCrossrefPreprintId = (
  work: Crossref.Work,
): Result.Result<CrossrefPreprintId, Preprints.PreprintIsUnavailable> =>
  Result.gen(function* () {
    const doi = work.DOI

    if (!isDoiFromSupportedPublisher(doi)) {
      return yield* Result.fail(new Preprints.PreprintIsUnavailable({ cause: doi }))
    }

    if (Doi.hasRegistrant('12688')(doi) && work['group-title'] !== 'Gates Foundation') {
      return yield* Result.fail(
        new Preprints.PreprintIsUnavailable({ cause: { doi, groupTitle: work['group-title'] } }),
      )
    }

    if (Doi.hasRegistrant('31234')(doi) && work['group-title'] !== 'PsyArXiv') {
      return yield* Result.fail(
        new Preprints.PreprintIsUnavailable({ cause: { doi, groupTitle: work['group-title'] } }),
      )
    }

    if (Doi.hasRegistrant('31730')(doi) && work['group-title'] !== 'AfricArXiv') {
      return yield* Result.fail(
        new Preprints.PreprintIsUnavailable({ cause: { doi, groupTitle: work['group-title'] } }),
      )
    }

    if (Doi.hasRegistrant('35542')(doi) && work['group-title'] !== 'EdArXiv') {
      return yield* Result.fail(
        new Preprints.PreprintIsUnavailable({ cause: { doi, groupTitle: work['group-title'] } }),
      )
    }

    const indeterminateId = Preprints.fromPreprintDoi(doi)

    if (indeterminateId._tag !== 'BiorxivOrMedrxivPreprintId') {
      return indeterminateId
    }

    const institutionName = work.institution?.[0].name

    if (institutionName === 'bioRxiv') {
      return new Preprints.BiorxivPreprintId({ value: indeterminateId.value })
    }

    if (institutionName === 'medRxiv') {
      return new Preprints.MedrxivPreprintId({ value: indeterminateId.value })
    }

    return yield* Result.fail(new Preprints.PreprintIsUnavailable({ cause: doi }))
  })

export const workToPreprint: (
  work: Crossref.Work,
) => Effect.Effect<
  Preprints.Preprint | Preprints.WithdrawnPreprint,
  Preprints.NotAPreprint | Preprints.PreprintIsUnavailable,
  LanguageDetection.LanguageDetection
> = Effect.fn('Crossref.workToPreprint')(function* (work) {
  yield* Effect.fromResult(ensureIsAPreprint(work))

  const id = yield* Effect.fromResult(determineCrossrefPreprintId(work))

  const workLanguage = Iso639.isIso6391(work.language) ? work.language : undefined

  const withdrawnTitle = getWithdrawnTitle(work)

  if (withdrawnTitle !== undefined) {
    return Preprints.WithdrawnPreprint({
      authors: Result.getOrUndefined(getAuthors(work.author)),
      id,
      posted: work.published,
      title: yield* UndefinedOr.match(withdrawnTitle.title, {
        onUndefined: () => Effect.undefined,
        onDefined: title => getTitle([title], id, workLanguage),
      }),
      abstract: yield* getAbstract(work.abstract, id, workLanguage),
    })
  }

  const authors = yield* Effect.fromResult(getAuthors(work.author))

  const title = yield* getTitle(work.title, id, workLanguage)

  const abstract = yield* getAbstract(work.abstract, id, workLanguage)

  return Preprints.Preprint({
    authors,
    id,
    posted: work.published,
    title,
    abstract,
    url: Url.setProtocol(work.resource.primary.URL, 'https'),
  })
})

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

// Crossref records notices of updates, including Retraction Watch's data.
const withdrawalUpdateTypes: ReadonlyArray<string> = ['removal', 'retraction', 'withdrawal']

const hasANoticeOfWithdrawal = (updatedBy: Crossref.Work['updated-by']): boolean =>
  Array.some(updatedBy ?? [], ({ type }) => Array.contains(withdrawalUpdateTypes, type))

const getWithdrawnTitle = (work: Crossref.Work): { title: string | undefined } | undefined => {
  const title = Array.head(work.title)

  const withdrawnTitle = Option.getOrUndefined(Option.flatMapNullishOr(title, removeWithdrawalStamp))

  if (withdrawnTitle !== undefined) {
    return withdrawnTitle
  }

  if (hasANoticeOfWithdrawal(work['updated-by'])) {
    return { title: Option.getOrUndefined(title) }
  }

  return undefined
}

const ensureIsAPreprint = (work: Crossref.Work): Result.Result<void, Preprints.NotAPreprint> =>
  work.type === 'posted-content' && work.subtype === 'preprint'
    ? Result.void
    : Result.fail(new Preprints.NotAPreprint({ cause: { type: work.type, subtype: work.subtype } }))

const getAuthors = (
  author: Crossref.Work['author'],
): Result.Result<Preprints.Preprint['authors'], Preprints.PreprintIsUnavailable> =>
  Array.match(author, {
    onEmpty: () => Result.fail(new Preprints.PreprintIsUnavailable({ cause: { author } })),
    onNonEmpty: authors =>
      Result.succeed(
        Array.map(
          authors,
          flow(
            Match.value,
            Match.when({ given: Match.string }, author => ({
              name: Name(`${author.given} ${author.family}`),
              orcid: author.ORCID,
            })),
            Match.when({ family: Match.string }, author => ({
              name: Name(author.family),
              orcid: author.ORCID,
            })),
            Match.when({ name: Match.string }, author => ({
              name: Name(author.name),
              orcid: undefined,
            })),
            Match.exhaustive,
          ),
        ),
      ),
  })

const getTitle = (
  title: Crossref.Work['title'],
  id: CrossrefPreprintId,
  workLanguage?: LanguageCode,
): Effect.Effect<Preprints.Preprint['title'], Preprints.PreprintIsUnavailable, LanguageDetection.LanguageDetection> =>
  pipe(
    Array.match(title, {
      onEmpty: () => new Preprints.PreprintIsUnavailable({ cause: { title } }),
      onNonEmpty: flow(
        title =>
          Effect.succeed({
            text: removeOuterBoldTags(sanitizeHtml(maybeDecode(title[0], id), { allowBlockLevel: false })),
          }),
        Effect.bind('language', ({ text }) =>
          Effect.catchTag(
            detectLanguageForServer({ id, text, workLanguage }),
            'UnableToDetectLanguage',
            error => new Preprints.PreprintIsUnavailable({ cause: error }),
          ),
        ),
      ),
    }),
    Effect.annotateSpans({ text: 'title' }),
  )

const getAbstract = (
  abstract: Crossref.Work['abstract'],
  id: CrossrefPreprintId,
  workLanguage?: LanguageCode,
): Effect.Effect<
  Preprints.Preprint['abstract'],
  Preprints.PreprintIsUnavailable,
  LanguageDetection.LanguageDetection
> =>
  abstract !== undefined
    ? pipe(
        Effect.succeed({
          text: transformJatsToHtml(maybeDecode(abstract, id)),
        }),
        Effect.bind('language', ({ text }) =>
          Effect.catchTag(
            detectLanguageForServer({ id, text, workLanguage }),
            'UnableToDetectLanguage',
            error => new Preprints.PreprintIsUnavailable({ cause: error }),
          ),
        ),
        Effect.annotateSpans({ text: 'abstract' }),
      )
    : Effect.succeed(undefined)

const maybeDecode = (text: string, preprintId: CrossrefPreprintId): string =>
  preprintId._tag === 'PreprintsorgPreprintId' ||
  preprintId._tag === 'ScieloPreprintId' ||
  preprintId._tag === 'SsrnPreprintId'
    ? text.startsWith('&lt;') || /&lt;[a-z]+.+?&gt;|&amp;[a-z]+;/i.test(text)
      ? decode(text)
      : text
    : text

const removeOuterBoldTags = (text: Html): Html =>
  rawHtml(text.toString().replace(/^(\s*)<b>([\s\S]*)<\/b>(\s*)$/i, '$1$2$3'))

const detectLanguageForServer = ({
  id,
  text,
  workLanguage,
}: {
  id: CrossrefPreprintId
  text: Html
  workLanguage?: LanguageCode
}): Effect.Effect<LanguageCode, LanguageDetection.UnableToDetectLanguage, LanguageDetection.LanguageDetection> =>
  Match.valueTags(id, {
    AdvancePreprintId: () => Effect.succeed('en' as const),
    AfricarxivOsfPreprintId: () => LanguageDetection.detectLanguageFrom(['en', 'fr'], text, workLanguage),
    AuthoreaPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    BiorxivPreprintId: () => Effect.succeed('en' as const),
    ChemrxivPreprintId: () => Effect.succeed('en' as const),
    CurvenotePreprintId: () => Effect.succeed('en' as const),
    EartharxivPreprintId: () => Effect.succeed('en' as const),
    EcoevorxivPreprintId: () => Effect.succeed('en' as const),
    EdarxivPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    EngrxivPreprintId: () => Effect.succeed('en' as const),
    JmirPreprintId: () => Effect.succeed('en' as const),
    LifecycleJournalPreprintId: () => Effect.succeed('en' as const),
    MedrxivPreprintId: () => Effect.succeed('en' as const),
    MetaarxivPreprintId: () => Effect.succeed('en' as const),
    NeurolibrePreprintId: () => Effect.succeed('en' as const),
    OsfPreprintsPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    PreprintsorgPreprintId: () => Effect.succeed('en' as const),
    PsyarxivPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    ResearchSquarePreprintId: () => Effect.succeed('en' as const),
    ScieloPreprintId: () => LanguageDetection.detectLanguageFrom(['en', 'es', 'pt'], text, workLanguage),
    ScienceOpenPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    SocarxivPreprintId: () => LanguageDetection.detectLanguage(text, workLanguage),
    SsrnPreprintId: () => Effect.succeed('en' as const),
    TechrxivPreprintId: () => Effect.succeed('en' as const),
    UmsidaPreprintId: () => Effect.succeed('en' as const),
    VerixivPreprintId: () => Effect.succeed('en' as const),
  })
