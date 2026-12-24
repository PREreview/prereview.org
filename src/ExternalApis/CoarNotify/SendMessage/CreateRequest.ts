import { Effect, pipe } from 'effect'
import { HttpClientRequest } from 'effect/http'
import { MessageSchema, type Message } from '../Types.ts'

export interface Options {
  readonly contentType?: 'application/ld+json' | 'application/json'
}

export const CreateRequest = (message: Message, { contentType = 'application/ld+json' }: Options = {}) =>
  pipe(
    HttpClientRequest.post(message.target.inbox),
    HttpClientRequest.schemaBodyJson(MessageSchema)(message),
    Effect.map(HttpClientRequest.setHeader('Content-Type', contentType)),
  )
