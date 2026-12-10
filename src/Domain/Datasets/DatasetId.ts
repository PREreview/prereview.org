import { Array, Data, flow, Match, Option, pipe, type Predicate, Result, Schema, SchemaTransformation } from 'effect'
import { Url, UrlParams } from 'effect/http'
import { Doi } from '../../types/index.ts'

export type DatasetId = typeof DatasetId.Type

export class DryadDatasetId extends Schema.TaggedClass<DryadDatasetId>()('DryadDatasetId', {
  value: Doi.RegistrantDoiSchema(
    '5061',
    '5068',
    '6071',
    '6078',
    '6086',
    '7272',
    '7280',
    '7291',
    '15146',
    '25338',
    '25349',
  ),
}) {}

export class ScieloDatasetId extends Schema.TaggedClass<ScieloDatasetId>()('ScieloDatasetId', {
  value: Doi.RegistrantDoiSchema('48331'),
}) {}

export class ZenodoDatasetId extends Schema.TaggedClass<ZenodoDatasetId>()('ZenodoDatasetId', {
  value: Doi.RegistrantDoiSchema('5281'),
}) {}

export const DatasetId = Schema.Union([DryadDatasetId, ScieloDatasetId, ZenodoDatasetId])

const DatasetDoiSchema = Schema.Union(Array.map(DatasetId.members, id => id.fields.value))

export const DatasetIdFromDoi = DatasetDoiSchema.pipe(
  Schema.decodeTo(
    Schema.toType(DatasetId),
    SchemaTransformation.transform({
      decode: doi =>
        Doi.hasRegistrant('48331')(doi)
          ? new ScieloDatasetId({ value: doi })
          : Doi.hasRegistrant('5281')(doi)
            ? new ZenodoDatasetId({ value: doi })
            : new DryadDatasetId({ value: doi }),
      encode: datasetId => datasetId.value,
    }),
  ),
)

export const DatasetIdFromString = Doi.DoiFromPrefixedStringSchema.pipe(Schema.decodeTo(DatasetIdFromDoi))

export const isDatasetDoi: Predicate.Refinement<Doi.Doi, DatasetId['value']> = Schema.is(DatasetDoiSchema)

export const parseDatasetDoi: (input: string) => Option.Option<DatasetId> = Schema.decodeOption(DatasetIdFromDoi)

export const fromDatasetDoi = <D extends DatasetId['value']>(doi: D): Extract<DatasetId, { value: D }> =>
  Schema.decodeSync(DatasetIdFromDoi)(doi) as never

export const fromUrl = (url: URL): Option.Option<DatasetId> =>
  pipe(
    Match.value(Url.mutate(url, url => (url.hostname = url.hostname.replace('www.', '')))),
    Match.when(
      url => ['doi.org', 'dx.doi.org'].includes(url.hostname),
      url => extractFromDoiPath(url.pathname.slice(1)),
    ),
    Match.when(
      url => url.hostname === 'datadryad.org',
      url => extractFromDryadPath(url.pathname.slice(1)),
    ),
    Match.when(
      url => url.hostname === 'data.scielo.org',
      url => extractFromScieloParams(UrlParams.fromInput(url.searchParams)),
    ),
    Match.when(
      url => url.hostname === 'zenodo.org',
      url => extractFromZenodoPath(url.pathname.slice(1)),
    ),
    Match.orElse(Option.none<DatasetId>),
  )

class UnsupportedDoi extends Data.TaggedError('UnsupportedDoi')<{ doi: Doi.Doi }> {}

class UnsupportedUrl extends Data.TaggedError('UnsupportedUrl')<{ url: URL }> {}

export const parseDatasetIdInput = pipe(
  Match.type<Doi.Doi | URL>(),
  Match.withReturnType<Result.Result<DatasetId, UnsupportedDoi | UnsupportedUrl>>(),
  Match.when(Match.string, doi => Result.fromOption(parseDatasetDoi(doi), () => new UnsupportedDoi({ doi }))),
  Match.when({ href: Match.string }, url => Result.fromOption(fromUrl(url), () => new UnsupportedUrl({ url }))),
  Match.exhaustive,
)

const extractFromDoiPath = flow(decodeURIComponent, parseDatasetDoi)

const extractFromDryadPath = flow(
  decodeURIComponent,
  Option.liftNullishOr(s => /^dataset\/doi:(.+?)\/?$/i.exec(s)?.[1]),
  Option.filter(Schema.is(DryadDatasetId.fields.value)),
  Option.andThen(doi => new DryadDatasetId({ value: doi })),
)

const extractFromScieloParams = (searchParams: UrlParams.UrlParams) =>
  pipe(
    UrlParams.getFirst(searchParams, 'persistentId'),
    Option.andThen(Option.liftNullishOr(s => /^doi:(.+)$/i.exec(s)?.[1])),
    Option.filter(Schema.is(ScieloDatasetId.fields.value)),
    Option.andThen(doi => new ScieloDatasetId({ value: doi })),
  )

const extractFromZenodoPath = flow(
  Option.liftNullishOr((s: string) => /^records?\/([1-9][0-9]*)(?:$|\/)/.exec(s)?.[1]),
  Option.andThen(id => parseDatasetDoi(`10.5281/zenodo.${id}`)),
)
