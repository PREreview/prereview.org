import { Array, flow, Function, Match, pipe, Result, Schema, SchemaTransformation, Tuple } from 'effect'
import * as RTE from 'fp-ts/lib/ReaderTaskEither.js'
import type * as TE from 'fp-ts/lib/TaskEither.js'
import type { LanguageCode } from 'iso-639-1'
import type { IndeterminatePreprintId, PreprintId } from '../../Domain/Preprints/index.ts'
import * as Preprints from '../../Domain/Preprints/index.ts'
import { EffectToFpts } from '../../RefactoringUtilities/index.ts'
import { DomainIdSchema, type DomainId } from '../../types/domain.ts'
import { FieldIdSchema, type FieldId } from '../../types/field.ts'
import { Doi, Iso639, Temporal } from '../../types/index.ts'
import type { OrcidId } from '../../types/OrcidId.ts'
import type { Pseudonym } from '../../types/Pseudonym.ts'
import { SubfieldIdSchema, type SubfieldId } from '../../types/subfield.ts'
import { UuidSchema, type Uuid } from '../../types/Uuid.ts'
import type { ScietyListEnv } from '../sciety-list/index.ts'

export interface Prereview {
  preprint: PreprintId
  createdAt: Temporal.PlainDate
  doi: Doi.Doi
  authors: ReadonlyArray<{ orcid: OrcidId } | { pseudonym: Pseudonym }>
  language?: LanguageCode
  type: 'full' | 'structured'
  club?: Uuid
  live: boolean
  requested: boolean
  domains: ReadonlyArray<DomainId>
  fields: ReadonlyArray<FieldId>
  subfields: ReadonlyArray<SubfieldId>
}

export interface GetPrereviewsEnv {
  getPrereviews: () => TE.TaskEither<'unavailable', ReadonlyArray<Prereview>>
}

const getPrereviews = (): RTE.ReaderTaskEither<GetPrereviewsEnv, 'unavailable', ReadonlyArray<Prereview>> =>
  RTE.asksReaderTaskEither(RTE.fromTaskEitherK(({ getPrereviews }) => getPrereviews()))

const PreprintIdWithDoiSchema = Schema.TemplateLiteralParser([
  'doi:',
  Preprints.IndeterminatePreprintIdFromDoiSchema,
]).pipe(
  Schema.decodeTo(
    Schema.toType(Preprints.IndeterminatePreprintIdWithDoi),
    SchemaTransformation.transform({ decode: Tuple.get(1), encode: id => ['doi:', id] as const }),
  ),
)

const PreprintIdFromPhilsciIdSchema = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.decodeTo(
    Schema.toType(Preprints.PhilsciPreprintId),
    SchemaTransformation.transform({
      decode: id => new Preprints.PhilsciPreprintId({ value: id }),
      encode: id => id.value,
    }),
  ),
)

const PhilsciPreprintIdSchema = Schema.TemplateLiteralParser([
  'https://philsci-archive.pitt.edu/',
  PreprintIdFromPhilsciIdSchema,
  '/',
]).pipe(
  Schema.decodeTo(
    Schema.toType(Preprints.PhilsciPreprintId),
    SchemaTransformation.transform({
      decode: Tuple.get(1),
      encode: id => ['https://philsci-archive.pitt.edu/', id, '/'] as const,
    }),
  ),
)

const PreprintIdSchema = Schema.Union([
  PreprintIdWithDoiSchema,
  Preprints.KtisisPreprintIdFromStringSchema,
  PhilsciPreprintIdSchema,
])

const ServerSchema = Schema.Literals([
  'advance',
  'africarxiv',
  'arcadia-science',
  'arxiv',
  'authorea',
  'biorxiv',
  'chemrxiv',
  'curvenote',
  'eartharxiv',
  'ecoevorxiv',
  'edarxiv',
  'engrxiv',
  'jmir-preprints',
  'jxiv',
  'ktisis',
  'lifecycle-journal',
  'medrxiv',
  'metaarxiv',
  'neurolibre',
  'osf',
  'osf-preprints',
  'philsci',
  'preprints.org',
  'psyarxiv',
  'psycharchives',
  'radial',
  'research-square',
  'scielo',
  'science-open',
  'socarxiv',
  'ssrn',
  'techrxiv',
  'umsida',
  'verixiv',
  'zenodo',
])

const PrereviewSchema = Schema.Struct({
  preprint: PreprintIdSchema,
  server: ServerSchema,
  createdAt: Temporal.PlainDateSchema,
  doi: Doi.DoiSchema,
  authors: Schema.Array(Schema.Struct({ author: Schema.String, authorType: Schema.Literals(['public', 'pseudonym']) })),
  language: Schema.optional(Iso639.Iso6391Schema),
  type: Schema.Literals(['full', 'structured']),
  club: Schema.optional(UuidSchema),
  live: Schema.Boolean,
  requested: Schema.Boolean,
  domains: Schema.Array(DomainIdSchema),
  fields: Schema.Array(FieldIdSchema),
  subfields: Schema.Array(SubfieldIdSchema),
})

type Server = (typeof ServerSchema.literals)[number]

interface TransformedPrereview {
  preprint: IndeterminatePreprintId
  server: Server
  createdAt: Temporal.PlainDate
  doi: Doi.Doi
  authors: ReadonlyArray<{ author: string; authorType: 'public' | 'pseudonym' }>
  language?: LanguageCode
  type: 'full' | 'structured'
  club?: Uuid
  live: boolean
  requested: boolean
  domains: ReadonlyArray<DomainId>
  fields: ReadonlyArray<FieldId>
  subfields: ReadonlyArray<SubfieldId>
}

const preprintIdToServer = Match.typeTags<PreprintId, Server>()({
  AdvancePreprintId: () => 'advance',
  AfricarxivFigsharePreprintId: () => 'africarxiv',
  AfricarxivOsfPreprintId: () => 'africarxiv',
  AfricarxivUbuntunetPreprintId: () => 'africarxiv',
  AfricarxivZenodoPreprintId: () => 'africarxiv',
  ArcadiaSciencePreprintId: () => 'arcadia-science',
  ArxivPreprintId: () => 'arxiv',
  AuthoreaPreprintId: () => 'authorea',
  BiorxivPreprintId: () => 'biorxiv',
  ChemrxivPreprintId: () => 'chemrxiv',
  CurvenotePreprintId: () => 'curvenote',
  EartharxivPreprintId: () => 'eartharxiv',
  EcoevorxivPreprintId: () => 'ecoevorxiv',
  EdarxivPreprintId: () => 'edarxiv',
  EngrxivPreprintId: () => 'engrxiv',
  JmirPreprintId: () => 'jmir-preprints',
  JxivPreprintId: () => 'jxiv',
  KtisisPreprintId: () => 'ktisis',
  LifecycleJournalPreprintId: () => 'lifecycle-journal',
  MedrxivPreprintId: () => 'medrxiv',
  MetaarxivPreprintId: () => 'metaarxiv',
  NeurolibrePreprintId: () => 'neurolibre',
  OsfPreprintId: () => 'osf',
  OsfPreprintsPreprintId: () => 'osf-preprints',
  PhilsciPreprintId: () => 'philsci',
  PreprintsorgPreprintId: () => 'preprints.org',
  PsyarxivPreprintId: () => 'psyarxiv',
  PsychArchivesPreprintId: () => 'psycharchives',
  RadialPreprintId: () => 'radial',
  ResearchSquarePreprintId: () => 'research-square',
  ScieloPreprintId: () => 'scielo',
  ScienceOpenPreprintId: () => 'science-open',
  SocarxivPreprintId: () => 'socarxiv',
  SsrnPreprintId: () => 'ssrn',
  TechrxivPreprintId: () => 'techrxiv',
  UmsidaPreprintId: () => 'umsida',
  VerixivPreprintId: () => 'verixiv',
  ZenodoPreprintId: () => 'zenodo',
})

const isAllowed = (authorizationHeader: string) =>
  pipe(
    RTE.ask<ScietyListEnv>(),
    RTE.chainEitherK(env =>
      EffectToFpts.either(
        Schema.decodeUnknownResult(Schema.TemplateLiteralParser(['Bearer ', env.scietyListToken]))(authorizationHeader),
      ),
    ),
    RTE.bimap(() => 'forbidden' as const, Function.constVoid),
  )

const transform = (prereview: Prereview): TransformedPrereview => ({
  preprint: prereview.preprint,
  server: preprintIdToServer(prereview.preprint),
  createdAt: prereview.createdAt,
  doi: prereview.doi,
  authors: Array.map(prereview.authors, author =>
    'orcid' in author
      ? { author: author.orcid, authorType: 'public' as const }
      : { author: author.pseudonym, authorType: 'pseudonym' as const },
  ),
  language: prereview.language,
  type: prereview.type,
  club: prereview.club,
  live: prereview.live,
  requested: prereview.requested,
  domains: prereview.domains,
  fields: prereview.fields,
  subfields: prereview.subfields,
})

export const reviewsData = (
  authorizationHeader: string,
): RTE.ReaderTaskEither<ScietyListEnv & GetPrereviewsEnv, 'forbidden' | 'unavailable', string> =>
  pipe(
    authorizationHeader,
    isAllowed,
    RTE.chainW(getPrereviews),
    RTE.map(Array.map(transform)),
    RTE.chainEitherKW(
      flow(
        Schema.encodeResult(Schema.fromJsonString(Schema.Array(PrereviewSchema))),
        Result.mapError(() => 'unavailable' as const),
        EffectToFpts.either,
      ),
    ),
  )
