import { Schema, SchemaTransformation } from 'effect'
import { Doi, Handle, Name } from '../../types/index.ts'

const LiteralsOrSingleElementTuple = <const L extends ReadonlyArray<string>>(literals: L) => {
  const schema = Schema.Literals(literals)

  return Schema.Union([
    schema,
    Schema.Tuple([schema]).pipe(
      Schema.decodeTo(
        schema,
        SchemaTransformation.transform<L[number], readonly [L[number]]>({
          decode: ([value]) => value,
          encode: value => [value],
        }),
      ),
    ),
  ])
}

export type RequestReview = Schema.Schema.Type<typeof RequestReviewSchema>

export const RequestReviewSchema = Schema.Struct({
  '@context': Schema.TupleWithRest(
    Schema.Tuple([
      Schema.Literal('https://www.w3.org/ns/activitystreams'),
      Schema.Literals(['https://coar-notify.net', 'https://coar-notify.net/', 'https://purl.org/coar/notify']),
    ]),
    [Schema.String],
  ),
  id: Schema.String,
  type: Schema.Tuple([Schema.Literal('Offer'), Schema.Literal('coar-notify:ReviewAction')]),
  origin: Schema.Struct({
    id: Schema.URLFromString,
    inbox: Schema.optionalKey(Schema.URLFromString),
    type: LiteralsOrSingleElementTuple(['Organization', 'Service']),
  }),
  target: Schema.Struct({
    id: Schema.URLFromString,
    inbox: Schema.URLFromString,
    type: LiteralsOrSingleElementTuple(['Organization', 'Service']),
  }),
  object: Schema.Struct({
    id: Schema.String,
    'ietf:cite-as': Schema.Union([Doi.DoiFromUrlSchema, Handle.HandleFromUrlSchema]),
  }),
  actor: Schema.Struct({
    id: Schema.URLFromString,
    type: LiteralsOrSingleElementTuple(['Application', 'Group', 'Organization', 'Person', 'Service']),
    name: Name.NameSchema,
  }),
})

export type AnnounceReview = Schema.Schema.Type<typeof AnnounceReviewSchema>

export const AnnounceReviewSchema = Schema.Struct({
  '@context': Schema.Tuple([
    Schema.Literal('https://www.w3.org/ns/activitystreams'),
    Schema.Literals(['https://coar-notify.net', 'https://coar-notify.net/', 'https://purl.org/coar/notify']),
  ]),
  id: Schema.URLFromString,
  type: Schema.Tuple([Schema.Literal('Announce'), Schema.Literal('coar-notify:ReviewAction')]),
  origin: Schema.Struct({
    id: Schema.URLFromString,
    inbox: Schema.optionalKey(Schema.URLFromString),
    type: LiteralsOrSingleElementTuple(['Organization', 'Service']),
  }),
  target: Schema.Struct({
    id: Schema.URLFromString,
    inbox: Schema.URLFromString,
    type: LiteralsOrSingleElementTuple(['Organization', 'Service']),
  }),
  context: Schema.Struct({
    id: Schema.URLFromString,
    'ietf:cite-as': Schema.Union([Doi.DoiFromUrlSchema, Schema.URLFromString]),
  }),
  object: Schema.Struct({
    id: Schema.URLFromString,
    'ietf:cite-as': Doi.DoiFromUrlSchema,
    type: Schema.Tuple([Schema.Literal('Page'), Schema.Literal('sorg:Review')]),
  }),
})

export type Message = typeof MessageSchema.Type

export const MessageSchema = Schema.Union([RequestReviewSchema, AnnounceReviewSchema])
