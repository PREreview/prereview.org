import { pipe, Schema } from 'effect'
import { HttpClientRequest } from 'effect/http'

const TextSchema = Schema.Struct({ title: Schema.String, abstract: Schema.optional(Schema.String) })

export const CreateRequest = (text: typeof TextSchema.Type) =>
  pipe(
    HttpClientRequest.post('https://api.openalex.org/text/topics'),
    HttpClientRequest.schemaBodyJson(TextSchema)(text),
  )
