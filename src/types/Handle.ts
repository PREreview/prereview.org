import {
  type Array,
  Effect,
  type Equivalence,
  Option,
  pipe,
  type Predicate,
  Schema,
  SchemaGetter,
  SchemaIssue,
  SchemaTransformation,
  Tuple,
} from 'effect'

export type Handle<P extends string = string> = `${P}/${string}` & HandleBrand

interface HandleBrand {
  readonly Handle: unique symbol
}

// A '.' or '..' prefix or final segment can't be resolved, as URLs drop dot segments.
export const isHandle: Predicate.Refinement<unknown, Handle> = (value): value is Handle =>
  typeof value === 'string' && /^[^\s/]+\/\S+$/u.test(value) && !/^\.{1,2}\//.test(value) && !/\/\.{1,2}$/.test(value)

export const parse = (input: string): Option.Option<Handle> => {
  const trimmed = input.trim()

  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    return Schema.decodeOption(HandleFromUrlSchema)(trimmed)
  }

  return Option.liftPredicate(trimmed.replace(/^(?:hdl:|info:hdl\/)/i, ''), isHandle)
}

export const getPrefix = <P extends string>(handle: Handle<P>): P => handle.slice(0, handle.indexOf('/')) as P

export const hasPrefix =
  <P extends string>(...prefixes: Array.NonEmptyReadonlyArray<P>): Predicate.Refinement<Handle, Handle<P>> =>
  (handle): handle is Handle<P> =>
    prefixes.includes(getPrefix(handle) as P)

// Encoding the slash after a dot segment stops URLs from dropping it.
export const toUrl = (handle: Handle): URL =>
  new URL(
    `https://hdl.handle.net/${handle
      .split('/')
      .map(encodeURIComponent)
      .join('/')
      .replaceAll(/\/(\.{1,2})\//g, '/$1%2F')}`,
  )

export const HandleSchema: Schema.Codec<Handle, string> = pipe(Schema.String, Schema.refine(isHandle))

export type PrefixHandleSchema<P extends string> = Schema.Codec<Handle<P>, string> & {
  readonly prefixes: Array.NonEmptyReadonlyArray<P>
}

export const PrefixHandleSchema = <P extends string>(
  ...prefixes: Array.NonEmptyReadonlyArray<P>
): PrefixHandleSchema<P> => Object.assign(pipe(HandleSchema, Schema.refine(hasPrefix(...prefixes))), { prefixes })

export const HandleFromPrefixedStringSchema: Schema.Codec<Handle, `hdl:${string}`> = Schema.TemplateLiteralParser([
  'hdl:',
  HandleSchema,
]).pipe(
  Schema.decodeTo(
    Schema.toType(HandleSchema),
    SchemaTransformation.transform({ decode: Tuple.get(1), encode: handle => ['hdl:', handle] as const }),
  ),
)

export const HandleFromUrlSchema: Schema.Codec<Handle, string> = Schema.URLFromString.pipe(
  Schema.decodeTo(Schema.toType(HandleSchema), {
    decode: SchemaGetter.transformEffect(url =>
      Effect.fromOption(fromUrl(url), () => new SchemaIssue.InvalidValue(undefined, url)),
    ),
    encode: SchemaGetter.transformEffect(handle => Effect.succeed(toUrl(handle))),
  }),
)

const fromUrl = (url: URL): Option.Option<Handle> =>
  url.hostname === 'hdl.handle.net'
    ? Option.liftPredicate(decodeURIComponent(url.pathname.slice(1)), isHandle)
    : Option.none()

// Prefixes are case-insensitive in the Global Handle Registry, but suffixes are case-sensitive by default (RFC 3651).
export const HandleEquivalence: Equivalence.Equivalence<Handle> = (a, b) =>
  getPrefix(a).toLowerCase() === getPrefix(b).toLowerCase() && a.slice(a.indexOf('/')) === b.slice(b.indexOf('/'))
