import {
  Array,
  Data,
  Effect,
  type Equivalence,
  Filter,
  Number,
  Option,
  Predicate,
  Schema,
  SchemaGetter,
  SchemaIssue,
  SchemaTransformation,
  Struct,
  Tuple,
  flow,
  pipe,
} from 'effect'
import { Url, UrlParams } from 'effect/http'
import * as D from 'io-ts/lib/Decoder.js'
import { P, match } from 'ts-pattern'
import { Doi, Handle } from '../../types/index.ts'

const NumberFromStringSchema = Schema.String.pipe(
  Schema.decodeTo(Schema.Number, {
    decode: SchemaGetter.transformEffect(string =>
      Option.match(Number.parse(string), {
        onNone: () => Effect.fail(new SchemaIssue.InvalidValue(undefined, string)),
        onSome: Effect.succeed,
      }),
    ),
    encode: SchemaGetter.String(),
  }),
)

export type PreprintId = typeof PreprintId.Type

export type PreprintIdWithDoi = typeof PreprintIdWithDoi.Type

export type IndeterminatePreprintId = typeof IndeterminatePreprintId.Type

export type IndeterminatePreprintIdWithDoi = typeof IndeterminatePreprintIdWithDoi.Type

export class AdvancePreprintId extends Schema.TaggedClass<AdvancePreprintId>()('AdvancePreprintId', {
  value: Doi.RegistrantDoiSchema('31124'),
}) {}

export type AfricarxivPreprintId = typeof AfricarxivPreprintId.Type

export class AfricarxivFigsharePreprintId extends Schema.TaggedClass<AfricarxivFigsharePreprintId>()(
  'AfricarxivFigsharePreprintId',
  {
    value: Doi.RegistrantDoiSchema('6084'),
  },
) {}

export class AfricarxivOsfPreprintId extends Schema.TaggedClass<AfricarxivOsfPreprintId>()('AfricarxivOsfPreprintId', {
  value: Doi.RegistrantDoiSchema('31730'),
}) {}

export class AfricarxivUbuntunetPreprintId extends Schema.TaggedClass<AfricarxivUbuntunetPreprintId>()(
  'AfricarxivUbuntunetPreprintId',
  {
    value: Doi.RegistrantDoiSchema('60763'),
  },
) {}

export class AfricarxivZenodoPreprintId extends Schema.TaggedClass<AfricarxivZenodoPreprintId>()(
  'AfricarxivZenodoPreprintId',
  {
    value: Doi.RegistrantDoiSchema('5281'),
  },
) {}

export const AfricarxivPreprintId = Schema.Union([
  AfricarxivFigsharePreprintId,
  AfricarxivOsfPreprintId,
  AfricarxivUbuntunetPreprintId,
  AfricarxivZenodoPreprintId,
])

export class ArcadiaSciencePreprintId extends Schema.TaggedClass<ArcadiaSciencePreprintId>()(
  'ArcadiaSciencePreprintId',
  {
    value: Doi.RegistrantDoiSchema('57844'),
  },
) {}

export class ArxivPreprintId extends Schema.TaggedClass<ArxivPreprintId>()('ArxivPreprintId', {
  value: Doi.RegistrantDoiSchema('48550'),
}) {}

export class AuthoreaPreprintId extends Schema.TaggedClass<AuthoreaPreprintId>()('AuthoreaPreprintId', {
  value: Doi.RegistrantDoiSchema('22541'),
}) {}

export class BiorxivPreprintId extends Schema.TaggedClass<BiorxivPreprintId>()('BiorxivPreprintId', {
  value: Doi.RegistrantDoiSchema('1101', '64898'),
}) {}

export class ChemrxivPreprintId extends Schema.TaggedClass<ChemrxivPreprintId>()('ChemrxivPreprintId', {
  value: Doi.RegistrantDoiSchema('26434'),
}) {}

export class CurvenotePreprintId extends Schema.TaggedClass<CurvenotePreprintId>()('CurvenotePreprintId', {
  value: Doi.RegistrantDoiSchema('62329'),
}) {}

export class EartharxivPreprintId extends Schema.TaggedClass<EartharxivPreprintId>()('EartharxivPreprintId', {
  value: Doi.RegistrantDoiSchema('31223'),
}) {}

export class EcoevorxivPreprintId extends Schema.TaggedClass<EcoevorxivPreprintId>()('EcoevorxivPreprintId', {
  value: Doi.RegistrantDoiSchema('32942'),
}) {}

export class EdarxivPreprintId extends Schema.TaggedClass<EdarxivPreprintId>()('EdarxivPreprintId', {
  value: Doi.RegistrantDoiSchema('35542'),
}) {}

export class EngrxivPreprintId extends Schema.TaggedClass<EngrxivPreprintId>()('EngrxivPreprintId', {
  value: Doi.RegistrantDoiSchema('31224'),
}) {}

export class JmirPreprintId extends Schema.TaggedClass<JmirPreprintId>()('JmirPreprintId', {
  value: Doi.RegistrantDoiSchema('2196'),
}) {}

export class JxivPreprintId extends Schema.TaggedClass<JxivPreprintId>()('JxivPreprintId', {
  value: Doi.RegistrantDoiSchema('51094'),
}) {}

export class LifecycleJournalPreprintId extends Schema.TaggedClass<LifecycleJournalPreprintId>()(
  'LifecycleJournalPreprintId',
  {
    value: Doi.RegistrantDoiSchema('17605', '71240'),
  },
) {}

export class MedrxivPreprintId extends Schema.TaggedClass<MedrxivPreprintId>()('MedrxivPreprintId', {
  value: Doi.RegistrantDoiSchema('1101', '64898'),
}) {}

export class MetaarxivPreprintId extends Schema.TaggedClass<MetaarxivPreprintId>()('MetaarxivPreprintId', {
  value: Doi.RegistrantDoiSchema('31222'),
}) {}

export class NeurolibrePreprintId extends Schema.TaggedClass<NeurolibrePreprintId>()('NeurolibrePreprintId', {
  value: Doi.RegistrantDoiSchema('55458'),
}) {}

export class KtisisPreprintId extends Schema.TaggedClass<KtisisPreprintId>()('KtisisPreprintId', {
  value: Handle.PrefixHandleSchema('20.500.14279'),
}) {}

export class OsfPreprintId extends Schema.TaggedClass<OsfPreprintId>()('OsfPreprintId', {
  value: Doi.RegistrantDoiSchema('17605'),
}) {}

export class OsfPreprintsPreprintId extends Schema.TaggedClass<OsfPreprintsPreprintId>()('OsfPreprintsPreprintId', {
  value: Doi.RegistrantDoiSchema('31219'),
}) {}

export class PhilsciPreprintId extends Schema.TaggedClass<PhilsciPreprintId>()('PhilsciPreprintId', {
  value: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
}) {}

export class PreprintsorgPreprintId extends Schema.TaggedClass<PreprintsorgPreprintId>()('PreprintsorgPreprintId', {
  value: Doi.RegistrantDoiSchema('20944'),
}) {}

export class PsyarxivPreprintId extends Schema.TaggedClass<PsyarxivPreprintId>()('PsyarxivPreprintId', {
  value: Doi.RegistrantDoiSchema('31234'),
}) {}

export class PsychArchivesPreprintId extends Schema.TaggedClass<PsychArchivesPreprintId>()('PsychArchivesPreprintId', {
  value: Doi.RegistrantDoiSchema('23668'),
}) {}

export class RadialPreprintId extends Schema.TaggedClass<RadialPreprintId>()('RadialPreprintId', {
  value: Doi.RegistrantDoiSchema('82153'),
}) {}

export class ResearchSquarePreprintId extends Schema.TaggedClass<ResearchSquarePreprintId>()(
  'ResearchSquarePreprintId',
  { value: Doi.RegistrantDoiSchema('21203') },
) {}

export class ScieloPreprintId extends Schema.TaggedClass<ScieloPreprintId>()('ScieloPreprintId', {
  value: Doi.RegistrantDoiSchema('1590'),
}) {}

export class ScienceOpenPreprintId extends Schema.TaggedClass<ScienceOpenPreprintId>()('ScienceOpenPreprintId', {
  value: Doi.RegistrantDoiSchema('14293'),
}) {}

export class SocarxivPreprintId extends Schema.TaggedClass<SocarxivPreprintId>()('SocarxivPreprintId', {
  value: Doi.RegistrantDoiSchema('31235'),
}) {}

export class SsrnPreprintId extends Schema.TaggedClass<SsrnPreprintId>()('SsrnPreprintId', {
  value: Doi.RegistrantDoiSchema('2139'),
}) {}

export class TechrxivPreprintId extends Schema.TaggedClass<TechrxivPreprintId>()('TechrxivPreprintId', {
  value: Doi.RegistrantDoiSchema('36227'),
}) {}

export class UmsidaPreprintId extends Schema.TaggedClass<UmsidaPreprintId>()('UmsidaPreprintId', {
  value: Doi.RegistrantDoiSchema('21070'),
}) {}

export class VerixivPreprintId extends Schema.TaggedClass<VerixivPreprintId>()('VerixivPreprintId', {
  value: Doi.RegistrantDoiSchema('12688'),
}) {}

export class ZenodoPreprintId extends Schema.TaggedClass<ZenodoPreprintId>()('ZenodoPreprintId', {
  value: Doi.RegistrantDoiSchema('5281'),
}) {}

export class BiorxivOrMedrxivPreprintId extends Schema.TaggedClass<BiorxivOrMedrxivPreprintId>()(
  'BiorxivOrMedrxivPreprintId',
  { value: Doi.RegistrantDoiSchema('1101', '64898') },
) {}

export class OsfOrLifecycleJournalPreprintId extends Schema.TaggedClass<OsfOrLifecycleJournalPreprintId>()(
  'OsfOrLifecycleJournalPreprintId',
  { value: Doi.RegistrantDoiSchema('17605') },
) {}

export class ZenodoOrAfricarxivPreprintId extends Schema.TaggedClass<ZenodoOrAfricarxivPreprintId>()(
  'ZenodoOrAfricarxivPreprintId',
  { value: Doi.RegistrantDoiSchema('5281') },
) {}

export const PreprintIdWithDoi = Schema.Union([
  AdvancePreprintId,
  AfricarxivPreprintId,
  ArcadiaSciencePreprintId,
  ArxivPreprintId,
  AuthoreaPreprintId,
  BiorxivPreprintId,
  ChemrxivPreprintId,
  CurvenotePreprintId,
  EartharxivPreprintId,
  EcoevorxivPreprintId,
  EdarxivPreprintId,
  EngrxivPreprintId,
  JmirPreprintId,
  JxivPreprintId,
  LifecycleJournalPreprintId,
  MedrxivPreprintId,
  MetaarxivPreprintId,
  NeurolibrePreprintId,
  OsfPreprintId,
  OsfPreprintsPreprintId,
  PreprintsorgPreprintId,
  PsyarxivPreprintId,
  PsychArchivesPreprintId,
  RadialPreprintId,
  ResearchSquarePreprintId,
  ScieloPreprintId,
  ScienceOpenPreprintId,
  SocarxivPreprintId,
  SsrnPreprintId,
  TechrxivPreprintId,
  UmsidaPreprintId,
  VerixivPreprintId,
  ZenodoPreprintId,
])

export const PreprintId = Schema.Union([PreprintIdWithDoi, KtisisPreprintId, PhilsciPreprintId])

export const IndeterminatePreprintIdWithDoi = Schema.Union([
  PreprintIdWithDoi,
  BiorxivOrMedrxivPreprintId,
  OsfOrLifecycleJournalPreprintId,
  ZenodoOrAfricarxivPreprintId,
])

export const IndeterminatePreprintId = Schema.Union([
  IndeterminatePreprintIdWithDoi,
  KtisisPreprintId,
  PhilsciPreprintId,
])

export class MultipleIndeterminatePreprintIds extends Data.TaggedClass('MultipleIndeterminatePreprintIds')<{
  ids: Array.NonEmptyArray<IndeterminatePreprintId>
}> {}

export const hasDoi = (id: IndeterminatePreprintId): id is IndeterminatePreprintIdWithDoi =>
  id._tag !== 'KtisisPreprintId' && id._tag !== 'PhilsciPreprintId'

export const PreprintIdEquivalence: Equivalence.Equivalence<IndeterminatePreprintId> = (a, b) => {
  if (a._tag === 'KtisisPreprintId' || b._tag === 'KtisisPreprintId') {
    return a._tag === 'KtisisPreprintId' && b._tag === 'KtisisPreprintId' && Handle.HandleEquivalence(a.value, b.value)
  }

  if (a._tag === 'PhilsciPreprintId' || b._tag === 'PhilsciPreprintId') {
    return a.value === b.value
  }

  return Doi.DoiEquivalence(a.value, b.value)
}

type PreprintIdWithDoiClass<R extends string> = Schema.Constraint & {
  readonly fields: { readonly value: Doi.RegistrantDoiSchema<R> }
}

type PreprintIdWithDoiSchema<R extends string> =
  | PreprintIdWithDoiClass<R>
  | Schema.Union<ReadonlyArray<PreprintIdWithDoiClass<R> | Schema.Union<ReadonlyArray<PreprintIdWithDoiClass<R>>>>>

const registrantsOf = <R extends string>(schema: PreprintIdWithDoiSchema<R>): ReadonlyArray<R> =>
  'members' in schema ? Array.flatMap(schema.members, registrantsOf) : schema.fields.value.registrants

export const PreprintDoiRegistrantSchema = Schema.Literals(Array.dedupe(registrantsOf(PreprintIdWithDoi)))

export const isPreprintDoi: Predicate.Refinement<Doi.Doi, IndeterminatePreprintIdWithDoi['value']> = Doi.hasRegistrant(
  ...PreprintDoiRegistrantSchema.literals,
)

export const IndeterminatePreprintIdFromDoiSchema = Doi.DoiSchema.pipe(
  Schema.decodeTo(Schema.toType(IndeterminatePreprintIdWithDoi), {
    decode: SchemaGetter.transformEffect(doi =>
      Effect.fromOption(
        parsePreprintDoi(doi),
        () => new SchemaIssue.InvalidValue({ message: 'Not a preprint DOI' }, doi),
      ),
    ),
    encode: SchemaGetter.transformEffect(id => Effect.succeed(id.value)),
  }),
)

const PhilsciPreprintIdFromNumberSchema = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.decodeTo(
    Schema.toType(PhilsciPreprintId),
    SchemaTransformation.transform({ decode: value => new PhilsciPreprintId({ value }), encode: Struct.get('value') }),
  ),
)

export const IndeterminatePreprintIdWithDoiFromStringSchema = Doi.DoiFromPrefixedStringSchema.pipe(
  Schema.decodeTo(IndeterminatePreprintIdFromDoiSchema),
)

export const PhilsciPreprintIdFromStringSchema = Schema.TemplateLiteralParser([
  'https://philsci-archive.pitt.edu/',
  PhilsciPreprintIdFromNumberSchema,
  '/',
]).pipe(
  Schema.decodeTo(
    Schema.toType(PhilsciPreprintId),
    SchemaTransformation.transform({
      decode: Tuple.get(1),
      encode: id => ['https://philsci-archive.pitt.edu/', id, '/'] as const,
    }),
  ),
)

export const KtisisPreprintIdFromStringSchema = Schema.TemplateLiteralParser([
  'hdl:',
  Handle.PrefixHandleSchema('20.500.14279'),
]).pipe(
  Schema.decodeTo(
    Schema.toType(KtisisPreprintId),
    SchemaTransformation.transform({
      decode: ([, value]) => new KtisisPreprintId({ value }),
      encode: id => ['hdl:', id.value] as const,
    }),
  ),
)

export const IndeterminatePreprintIdFromStringSchema: Schema.Codec<
  IndeterminatePreprintId,
  `doi:${string}` | `hdl:${string}` | `https://philsci-archive.pitt.edu/${number}/`
> = Schema.Union([
  IndeterminatePreprintIdWithDoiFromStringSchema,
  KtisisPreprintIdFromStringSchema,
  PhilsciPreprintIdFromStringSchema,
])

export const PreprintDoiD: D.Decoder<unknown, IndeterminatePreprintIdWithDoi['value']> = pipe(
  Doi.DoiC,
  D.refine(isPreprintDoi, 'DOI'),
)

export const parsePreprintHandle: (input: string) => Option.Option<KtisisPreprintId> = flow(
  Handle.parse,
  Option.filter(Handle.hasPrefix('20.500.14279')),
  Option.map(value => new KtisisPreprintId({ value })),
)

export const parsePreprintDoi: (input: string) => Option.Option<IndeterminatePreprintIdWithDoi> = flow(
  Doi.parse,
  Option.filter(isPreprintDoi),
  Option.map(fromPreprintDoi),
)

export function fromPreprintDoi<D extends IndeterminatePreprintIdWithDoi['value']>(
  doi: D,
): Extract<IndeterminatePreprintId, { value: D }>
export function fromPreprintDoi(doi: IndeterminatePreprintIdWithDoi['value']): IndeterminatePreprintIdWithDoi {
  return match(doi)
    .when(Doi.hasRegistrant('1101'), doi => new BiorxivOrMedrxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('1590'), doi => new ScieloPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('2139'), doi => new SsrnPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('2196'), doi => new JmirPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('5281'), doi => new ZenodoOrAfricarxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('6084'), doi => new AfricarxivFigsharePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('12688'), doi => new VerixivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('14293'), doi => new ScienceOpenPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('17605'), doi => new OsfOrLifecycleJournalPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('21203'), doi => new ResearchSquarePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('22541'), doi => new AuthoreaPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('23668'), doi => new PsychArchivesPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('26434'), doi => new ChemrxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('20944'), doi => new PreprintsorgPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('21070'), doi => new UmsidaPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31124'), doi => new AdvancePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31219'), doi => new OsfPreprintsPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31222'), doi => new MetaarxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31223'), doi => new EartharxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31224'), doi => new EngrxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31234'), doi => new PsyarxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31235'), doi => new SocarxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('31730'), doi => new AfricarxivOsfPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('32942'), doi => new EcoevorxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('35542'), doi => new EdarxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('36227'), doi => new TechrxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('48550'), doi => new ArxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('51094'), doi => new JxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('55458'), doi => new NeurolibrePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('57844'), doi => new ArcadiaSciencePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('60763'), doi => new AfricarxivUbuntunetPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('62329'), doi => new CurvenotePreprintId({ value: doi }))
    .when(Doi.hasRegistrant('64898'), doi => new BiorxivOrMedrxivPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('71240'), doi => new LifecycleJournalPreprintId({ value: doi }))
    .when(Doi.hasRegistrant('82153'), doi => new RadialPreprintId({ value: doi }))
    .exhaustive()
}

export function fromUrl(url: URL): ReadonlyArray<IndeterminatePreprintId> {
  return match([url.hostname.replace('www.', ''), decodeURIComponent(url.pathname.slice(1))])
    .with([P.union('doi.org', 'dx.doi.org'), P.select()], extractFromDoiPath)
    .with(['africarxiv.figshare.com', P.select()], extractFromFigsharePath('africarxiv'))
    .with(['arxiv.org', P.select()], extractFromArxivPath)
    .with(['authorea.com', P.select()], extractFromAuthoreaPath)
    .with(['biorxiv.org', P.select()], extractFromBiorxivMedrxivPath('biorxiv'))
    .with(['edarxiv.org', P.select()], extractFromEdarxivPath)
    .with(['engrxiv.org', P.select()], extractFromEngrxivPath)
    .with(['jxiv.jst.go.jp', P.select()], extractFromJxivPath)
    .with(['medrxiv.org', P.select()], extractFromBiorxivMedrxivPath('medrxiv'))
    .with([P.union('neurolibre.org', 'preprint.neurolibre.org'), P.select()], extractFromNeurolibrePath)
    .with(['osf.io', P.select()], extractFromOsfPath)
    .with(['hdl.handle.net', P.select()], extractFromKtisisPath)
    .with(['ktisis.cut.ac.cy', P.select()], path => extractFromKtisisPath(path.replace(/^handle\//, '')))
    .with(['philsci-archive.pitt.edu', P.select()], extractFromPhilsciPath)
    .with(['preprints.jmir.org', P.select()], extractFromJmirPath)
    .with(['preprints.org', P.select()], extractFromPreprintsorgPath)
    .with(['psyarxiv.com', P.select()], extractFromPsyarxivPath)
    .with([P.union('researchsquare.com', 'assets.researchsquare.com'), P.select()], extractFromResearchSquarePath)
    .with(['preprints.scielo.org', P.select()], extractFromScieloPath)
    .with(['scienceopen.com', 'hosted-document'], () => extractFromScienceOpenQueryString(Url.urlParams(url)))
    .with(['ssrn.com', P.select()], extractFromSsrnPath)
    .with([P.union('download.ssrn.com', 'papers.ssrn.com'), P.string], () =>
      extractFromSsrnQueryString(Url.urlParams(url)),
    )
    .with(['techrxiv.org', P.select()], extractFromTechrxivPath)
    .with(['zenodo.org', P.select()], extractFromZenodoPath)
    .otherwise(Array.empty)
}

const extractFromDoiPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  parsePreprintDoi,
  Array.fromOption,
)

const extractFromArxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /\/((?:[a-z]+-[a-z]{2}\/)?[0-9.]+)(?:v[1-9][0-9]*)?(?:\..*)?$/i.exec(s)?.[1]),
  Option.andThen(flow(suffix => `10.48550/arXiv.${suffix}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromAuthoreaPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^doi\/full\/(.+?)$/i.exec(s)?.[1]),
  Option.filter(Predicate.compose(Doi.isDoi, Doi.hasRegistrant('22541'))),
  Option.andThen(doi => new AuthoreaPreprintId({ value: doi })),
  Array.fromOption,
)

const extractFromBiorxivMedrxivPath =
  (type: 'biorxiv' | 'medrxiv') =>
  (path: string): ReadonlyArray<IndeterminatePreprintId> =>
    pipe(
      extractDoiFromBiorxivMedrxivPathWithPrefix(path),
      Option.orElse(() => extractDoiFromBiorxivMedrxivPathWithoutPrefix(path)),
      Option.match({ onSome: Array.ensure, onNone: Array.empty }),
      Array.map(doi =>
        type === 'biorxiv' ? new BiorxivPreprintId({ value: doi }) : new MedrxivPreprintId({ value: doi }),
      ),
    )

const extractDoiFromBiorxivMedrxivPathWithPrefix: (path: string) => Option.Option<BiorxivOrMedrxivPreprintId['value']> =
  flow(
    Option.liftNullishOr(
      s => /(?:^|\/)(?:content|lookup)\/(?:.+?\/)?(10\.[0-9.]+\/[0-9.]+)(?:v[1-9][0-9]*)?(?:[./].*)?$$/i.exec(s)?.[1],
    ),
    Option.filter(Predicate.compose(Doi.isDoi, Doi.hasRegistrant('1101', '64898'))),
  )

const extractDoiFromBiorxivMedrxivPathWithoutPrefix: (
  path: string,
) => Option.Option<ReadonlyArray<BiorxivOrMedrxivPreprintId['value']>> = flow(
  Option.liftNullishOr(s => /(?:^|\/)(?:content|lookup)\/.+\/([0-9.]+)(?:v[1-9][0-9]*)?(?:[./].*)?$/i.exec(s)?.[1]),
  Option.andThen(suffix =>
    Array.filter(
      [`10.1101/${suffix}`, `10.64898/${suffix}`],
      Predicate.compose(Doi.isDoi, Doi.hasRegistrant('1101', '64898')),
    ),
  ),
)

const extractFromEdarxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^(?:preprints\/)?([a-z0-9]+)(?:\/?$|\/download)/i.exec(s)?.[1]),
  Option.andThen(flow(id => `10.35542/osf.io/${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromEngrxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^preprint\/[^/]+\/([1-9][0-9]*)(?:\/|$)/i.exec(s)?.[1]),
  Option.andThen(flow(id => `10.31224/${id}`, parsePreprintDoi)),
  Array.fromOption,
)

// oxlint-disable-next-line typescript/no-unused-vars
const extractFromFigsharePath = (type: 'africarxiv'): ((path: string) => ReadonlyArray<IndeterminatePreprintId>) =>
  flow(
    Option.liftNullishOr(s => /^articles\/(?:.+?\/){2}([1-9][0-9]*)(?:$|\/)/i.exec(s)?.[1]),
    Option.andThen(id => `10.6084/m9.figshare.${id}.v1`),
    Option.filter(Predicate.compose(Doi.isDoi, Doi.hasRegistrant('6084'))),
    Option.andThen(doi => new AfricarxivFigsharePreprintId({ value: doi })),
    Array.fromOption,
  )

const extractFromJmirPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^preprint\/([1-9][0-9]*)(?:\/|$)/i.exec(s)?.[1]),
  Option.andThen(flow(id => `10.2196/preprints.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromJxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^index\.php\/jxiv\/preprint\/(?:view|download)\/([1-9][0-9]*)(?:\/|$)/.exec(s)?.[1]),
  Option.andThen(flow(id => `10.51094/jxiv.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromNeurolibrePath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^(?:papers\/)?10.55458\/neurolibre\.([0-9]+)(?:\/|\.|$)/.exec(s)?.[1]),
  Option.andThen(flow(id => `10.55458/neurolibre.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromOsfPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s =>
    /^(?:(preprints)\/)?(?:(africarxiv|edarxiv|metaarxiv|psyarxiv|socarxiv)\/)?([a-z0-9]+)(?:_v([1-9][0-9]*))?(?:$|\/)/i.exec(
      s,
    ),
  ),
  Option.andThen(([, preprints, server, id, version]) =>
    match([preprints, server])
      .with([P.optional('preprints'), 'africarxiv'], () => makeOsfDois('31730', `${id}`, version))
      .with([P.optional('preprints'), 'edarxiv'], () => makeOsfDois('35542', `${id}`, version))
      .with([P.optional('preprints'), 'metaarxiv'], () => makeOsfDois('31222', `${id}`, version))
      .with([P.optional('preprints'), 'psyarxiv'], () => makeOsfDois('31234', `${id}`, version))
      .with([P.optional('preprints'), 'socarxiv'], () => makeOsfDois('31235', `${id}`, version))
      .with(['preprints', P.optional(undefined)], () => makeOsfDois('31219', `${id}`, version))
      .otherwise(() => [...makeOsfDois('17605', `${id}`, version), ...makeOsfDois('31219', `${id}`, version)]),
  ),
  Option.getOrElse(Array.empty<string>),
  Array.filterMap(Filter.fromPredicateOption(parsePreprintDoi)),
)

const makeOsfDois = (prefix: string, id: string, version: string | undefined) =>
  typeof version === 'string'
    ? [`10.${prefix}/osf.io/${id}_v${version}`, `10.${prefix}/osf.io/${id}`]
    : Array.of(`10.${prefix}/osf.io/${id}`)

const extractFromKtisisPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^(20\.500\.14279\/[^/]+)/.exec(s)?.[1]),
  Option.andThen(Schema.decodeOption(KtisisPreprintId.fields.value)),
  Option.andThen(value => new KtisisPreprintId({ value })),
  Array.fromOption,
)

const extractFromPhilsciPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^(?:id\/eprint\/|cgi\/export\/)?([1-9][0-9]*)(?:\/|$)/.exec(s)?.[1]),
  Option.andThen(Schema.decodeOption(NumberFromStringSchema)),
  Option.andThen(id => new PhilsciPreprintId({ value: id })),
  Array.fromOption,
)

const extractFromPreprintsorgPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^manuscript\/([a-z0-9.]+)\/(v[1-9][0-9]*)(?:$|\/)/i.exec(s)),
  Option.andThen(flow(([, id, version]) => `10.20944/preprints${id}.${version}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromPsyarxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^(?:preprints\/)?([a-z0-9]+)(?:\/?$|\/download)/i.exec(s)?.[1]),
  Option.andThen(flow(id => `10.31234/osf.io/${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromResearchSquarePath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /\/(rs-[1-9][0-9]*\/v[1-9][0-9]*)(?:[./]|$)/.exec(s)?.[1]),
  Option.andThen(flow(id => `10.21203/rs.3.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromScieloPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^index\.php\/scielo\/preprint\/(?:view|download)\/([1-9][0-9]*)(?:\/|$)/.exec(s)?.[1]),
  Option.andThen(flow(id => `10.1590/SciELOPreprints.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromScienceOpenQueryString = flow(
  UrlParams.getFirst('doi'),
  Option.andThen(parsePreprintDoi),
  Array.fromOption,
)

const extractFromSsrnPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^abstract=([1-9][0-9]*)(?:\/|$)/i.exec(s)?.[1]),
  Option.andThen(flow(id => `10.2139/ssrn.${id}`, parsePreprintDoi)),
  Array.fromOption,
)

const extractFromSsrnQueryString = (urlParams: UrlParams.UrlParams) =>
  pipe(
    UrlParams.getFirst(urlParams, 'abstractid'),
    Option.orElse(() => UrlParams.getFirst(urlParams, 'abstractId')),
    Option.orElse(() => UrlParams.getFirst(urlParams, 'abstract_id')),
    Option.andThen(flow(id => `10.2139/ssrn.${id}`, parsePreprintDoi)),
    Array.fromOption,
  )

const extractFromTechrxivPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^doi\/(?:full|pdf|xml)\/(.+?)$/i.exec(s)?.[1]),
  Option.filter(Predicate.compose(Doi.isDoi, Doi.hasRegistrant('36227'))),
  Option.andThen(doi => new TechrxivPreprintId({ value: doi })),
  Array.fromOption,
)

const extractFromZenodoPath: (path: string) => ReadonlyArray<IndeterminatePreprintId> = flow(
  Option.liftNullishOr(s => /^records?\/([1-9][0-9]*)(?:$|\/)/.exec(s)?.[1]),
  Option.andThen(flow(id => `10.5281/zenodo.${id}`, parsePreprintDoi)),
  Array.fromOption,
)
