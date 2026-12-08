import * as Doi from 'doi-ts'
import {
  type Array,
  Effect,
  type Equivalence,
  pipe,
  Schema,
  SchemaGetter,
  SchemaIssue,
  SchemaTransformation,
  Tuple,
} from 'effect'
import * as C from 'io-ts/lib/Codec.js'
import * as D from 'io-ts/lib/Decoder.js'
import { FptsToEffect } from '../RefactoringUtilities/index.ts'

export { Doi, getRegistrant, hasRegistrant, isDoi, toUrl } from 'doi-ts'

export const DoiSchema: Schema.Codec<Doi.Doi, string> = pipe(Schema.String, Schema.refine(Doi.isDoi))

export type RegistrantDoiSchema<R extends string> = Schema.Codec<Doi.Doi<R>, string> & {
  readonly registrants: Array.NonEmptyReadonlyArray<R>
}

export const RegistrantDoiSchema = <R extends string>(
  ...registrants: Array.NonEmptyReadonlyArray<R>
): RegistrantDoiSchema<R> =>
  Object.assign(pipe(DoiSchema, Schema.refine(Doi.hasRegistrant(...registrants))), { registrants })

export const DoiFromUrlSchema: Schema.Codec<Doi.Doi, string> = Schema.URLFromString.pipe(
  Schema.decodeTo(Schema.toType(DoiSchema), {
    decode: SchemaGetter.transformEffect(s =>
      Effect.fromOption(parse(s.href), () => new SchemaIssue.InvalidValue(undefined, s)),
    ),
    encode: SchemaGetter.transformEffect(doi => Effect.succeed(Doi.toUrl(doi))),
  }),
)

export const DoiFromPrefixedStringSchema: Schema.Codec<Doi.Doi, `doi:${string}`> = Schema.TemplateLiteralParser([
  'doi:',
  DoiSchema,
]).pipe(
  Schema.decodeTo(
    Schema.toType(DoiSchema),
    SchemaTransformation.transform({ decode: Tuple.get(1), encode: doi => ['doi:', doi] as const }),
  ),
)

export const parse = FptsToEffect.optionK(Doi.parse)

export const DoiEquivalence: Equivalence.Equivalence<Doi.Doi> = Doi.Eq.equals

export type Registrant<D extends Doi.Doi> = D extends Doi.Doi<infer R> ? R : never

export const DoiC = C.fromDecoder(D.fromRefinement(Doi.isDoi, 'DOI'))
